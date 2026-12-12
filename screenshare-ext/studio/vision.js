export function ask(message, initial) {
  return new Promise((resolve) => {
    const dialog = document.createElement("dialog");
    const label = document.createElement("label");
    label.textContent = message;
    const field = document.createElement("textarea");
    if (initial !== undefined) {
      field.value = initial;
      field.maxLength = 400;
      label.append(field);
    }
    const yes = document.createElement("button"),
      no = document.createElement("button");
    yes.textContent = "Confirm";
    no.textContent = "Cancel";
    const finish = (value) => {
      dialog.remove();
      resolve(value);
    };
    yes.onclick = () => finish(initial === undefined ? true : field.value);
    no.onclick = () => finish(null);
    dialog.oncancel = (e) => {
      e.preventDefault();
      finish(null);
    };
    dialog.append(label, no, yes);
    document.body.append(dialog);
    dialog.showModal();
  });
}
const rpc = (operation, data) =>
  chrome.runtime.sendMessage({
    type: "STUDIO_REQUEST",
    operation,
    data,
    account,
  });
let account;
function signInButton(restore) {
  const btn = document.createElement("button");
  btn.textContent = "Sign in with Google";
  btn.onclick = async () => {
    btn.disabled = true;
    try {
      const r = await chrome.runtime.sendMessage({ type: "STUDIO_SIGN_IN" });
      if (r.success) await restore();
    } finally {
      btn.disabled = false;
    }
  };
  return btn;
}
export async function mountVision(onChange, onLost) {
  const session = await chrome.runtime
    .sendMessage({ type: "CHECK_AUTH" })
    .catch(() => null);
  if (!session?.authenticated || !session.account) {
    document.body.hidden = false;
    document.body.replaceChildren(signInButton(() => location.reload()));
    throw Error("Sign-in required");
  }
  account = session.account;
  const key = "ai:cloudflare:" + account,
    toggle = document.querySelector("#ai-enabled"),
    status = document.querySelector("#ai-status");
  toggle.checked = Boolean((await chrome.storage.local.get(key))[key]);
  let checkedAt = performance.now();
  let generation = 0,
    busy = false,
    last = "",
    signature = null,
    locked = false;
  function lock() {
    if (locked) return;
    locked = true;
    generation++;
    toggle.checked = false;
    onLost?.();
    const main = document.querySelector("main");
    main.hidden = true;
    main.inert = true;
    const button = signInButton(async () => {
      const session = await chrome.runtime.sendMessage({ type: "CHECK_AUTH" });
      if (session.account !== account) {
        button.title = "Use the original account to recover this draft.";
        return;
      }
      locked = false;
      button.remove();
      main.hidden = false;
      main.inert = false;
      toggle.checked = Boolean((await chrome.storage.local.get(key))[key]);
    });
    document.body.prepend(button);
  }
  chrome.storage.onChanged.addListener((changes, area) => {
    if (
      area === "local" &&
      changes.studioSession &&
      changes.studioSession.newValue?.account !== account
    )
      lock();
    if (
      area === "local" &&
      changes[key] &&
      toggle.checked !== !!changes[key].newValue
    ) {
      generation++;
      toggle.checked = !!changes[key].newValue;
      last = "";
      onChange?.();
    }
  });
  setInterval(async () => {
    const current = await chrome.runtime
      .sendMessage({ type: "CHECK_AUTH" })
      .catch(() => null);
    if (!current || current.unavailable) return;
    if (current.account !== account) lock();
    else checkedAt = performance.now();
  }, 30000);
  toggle.onchange = async () => {
    let enabled = toggle.checked;
    if (
      enabled &&
      typeof browser !== "undefined" &&
      browser.runtime.getBrowserInfo
    ) {
      enabled = await browser.permissions
        .request({ data_collection: ["websiteContent"] })
        .catch(() => false);
      toggle.checked = enabled;
    }
    if (
      enabled &&
      !(await ask(
        "Send screenshots and selected recording frames to AI Agent for automatic annotations? This choice is remembered for your account.",
      ))
    ) {
      toggle.checked = false;
      return;
    }
    generation++;
    await chrome.storage.local.set({ [key]: enabled });
    status.textContent = enabled ? "AI enabled" : "AI paused";
    onChange?.();
  };
  const pick = document.createElement("button");
  pick.type = "button";
  pick.textContent = "Choose existing folder";
  document.querySelector("#folder").after(pick);
  pick.onclick = async () => {
    const result = await chrome.runtime.sendMessage({ type: "PICK_FOLDER" });
    if (result.folder)
      document.querySelector("#folder").value = "drive-folder:" + result.folder;
    else status.textContent = result.error;
  };
  document.body.hidden = false;
  return {
    account,
    active: () => !locked,
    async verify() {
      if (locked) return false;
      if (performance.now() - checkedAt < 4000) return true;
      const current = await chrome.runtime
        .sendMessage({ type: "CHECK_AUTH" })
        .catch(() => null);
      if (!current || current.unavailable) return false;
      if (current.account !== account) {
        lock();
        return false;
      }
      checkedAt = performance.now();
      return true;
    },
    enabled: () => toggle.checked && !locked,
    reset() {
      generation++;
      last = "";
      signature = null;
    },
    async analyze(source, valid, accept) {
      if (!toggle.checked || locked || busy) return false;
      const w = source.videoWidth || source.width,
        h = source.videoHeight || source.height;
      if (!w || !h) return false;
      const scale = Math.min(1, 1280 / Math.max(w, h));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(w * scale));
      canvas.height = Math.max(1, Math.round(h * scale));
      canvas
        .getContext("2d")
        .drawImage(source, 0, 0, canvas.width, canvas.height);
      const small = document.createElement("canvas");
      small.width = 48;
      small.height = 32;
      const sc = small.getContext("2d");
      sc.drawImage(canvas, 0, 0, 48, 32);
      const pixels = sc.getImageData(0, 0, 48, 32).data;
      if (source.videoWidth && signature) {
        let changed = 0;
        for (let i = 0; i < pixels.length; i += 4)
          if (
            Math.abs(pixels[i] - signature[i]) +
              Math.abs(pixels[i + 1] - signature[i + 1]) +
              Math.abs(pixels[i + 2] - signature[i + 2]) >
            32
          )
            changed++;
        if (changed < 3) return false;
      }
      signature = pixels;
      const image = canvas.toDataURL("image/jpeg", 0.68).split(",")[1];
      if (image === last || image.length > 730000) return false;
      last = image;
      busy = true;
      const revision = generation;
      status.textContent = "Analyzing…";
      try {
        const result = await rpc("analyze", { image, provider: "cloudflare-workers-ai" });
        if (revision !== generation || !valid()) return true;
        if (result.error) throw Error(result.error);
        status.textContent = result.label
          ? "Suggested by AI · " + result.label
          : "No clear issue detected";
        if (result.label)
          accept({
            tool: "text",
            text: result.label,
            color: "#7121ab",
            size: Math.max(16, Math.round(w / 55)),
            points: [{ x: 12, y: 12 }],
            ai: true,
            evidence: result.evidence,
            box: result.box?.map((v, i) => (v * (i % 2 ? w : h)) / 1000),
          });
      } catch (e) {
        if (revision === generation) status.textContent = e.message;
      } finally {
        busy = false;
      }
      return true;
    },
  };
}
export function suggestionControls(actions, refresh, editorUi) {
  const edit = document.querySelector("#ai-edit"),
    share = document.querySelector("#ai-share");
  const bar = document.querySelector("#editor-ai-bar");
  const menu = bar ? null : document.createElement("select");
  const selection = document.querySelector("#ai-selection");
  const options = document.querySelector("#ai-options");
  if (menu) {
    menu.setAttribute("aria-label", "AI suggestions");
    edit.before(menu);
  }
  const remove = document.createElement("button");
  remove.textContent = bar ? "Remove" : "Remove suggestion";
  remove.setAttribute("aria-label", "Remove suggestion");
  edit.after(remove);
  if (bar) {
    const accept = document.createElement("button");
    accept.type = "button";
    accept.className = "ai-accept";
    accept.textContent = "✓ Accept";
    selection.parentElement.after(accept);
    accept.onclick = () => {
      const item = selected();
      if (!item || item.accepted) return;
      editorUi?.beforeChange();
      actions[index] = { ...item, accepted: true };
      refresh();
      bar.animate([{ transform: 'scale(.97)' }, { transform: 'scale(1)' }], {
        duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 180,
      });
    };
  }
  let index = -1;
  const selected = () => actions[menu ? Number(menu.value) : index];
  function sync() {
    const suggestions = actions.flatMap((action, i) => action.ai ? [{ action, i }] : []);
    if (bar) {
      if (!suggestions.some((entry) => entry.i === index)) index = suggestions.at(-1)?.i ?? -1;
      bar.hidden = !suggestions.length || !document.querySelector("#ai-enabled").checked;
      const item = actions[index];
      selection.textContent = "✦ " + (item?.text || "Suggestion");
      const accept = bar.querySelector(".ai-accept");
      accept.textContent = item?.accepted ? "✓ Kept" : "✓ Accept";
      accept.disabled = Boolean(item?.accepted);
      editorUi?.selected(bar.hidden ? null : item);
      options.replaceChildren(...suggestions.map(({ action, i }, position) => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = suggestions.length > 1 ? `${position + 1}. ${action.text}` : action.text;
        button.setAttribute("aria-pressed", String(index === i));
        button.onclick = () => { index = i; options.parentElement.open = false; sync(); selection.focus(); };
        return button;
      }));
      return;
    }
    const old = menu.value;
    menu.replaceChildren(...suggestions.map(({ action, i }) => new Option(
      (action.start === undefined ? "" : Math.floor(action.start) + "s · ") + action.text, i,
    )));
    if ([...menu.options].some((option) => option.value === old)) menu.value = old;
    else menu.selectedIndex = menu.options.length - 1;
    for (const el of [menu, edit, share, remove]) el.hidden = !suggestions.length;
  }
  const key = "correction-receipts:" + account;
  const ids = new Set();
  function receipt(id) {
    if (ids.has(id)) return;
    ids.add(id);
    const btn = document.createElement("button");
    btn.textContent = "Withdraw correction " + id.slice(0, 5);
    btn.onclick = async () => {
      if ((await rpc("withdraw", { id })).ok) {
        ids.delete(id);
        await chrome.storage.local.set({ [key]: [...ids] });
        btn.remove();
      }
    };
    share.after(btn);
  }
  chrome.storage.local
    .get(key)
    .then((data) => (data[key] || []).forEach(receipt));
  function updateText(item, revised) {
    const index = actions.indexOf(item);
    const text = revised?.trim().slice(0, 100);
    if (!text || text === item.text || index < 0) return;
    editorUi?.beforeChange();
    actions[index] = { ...item, text };
    refresh();
    sync();
  }
  edit.onclick = async () => {
    const item = selected();
    if (!item) return;
    if (!bar) { updateText(item, await ask("Edit AI annotation", item.text)); return; }
    if (bar.querySelector("form")) return;
    const form = document.createElement("form");
    form.className = "ai-edit-form";
    const input = document.createElement("input");
    input.className = "ai-input";
    input.setAttribute("aria-label", "Edit AI annotation");
    input.maxLength = 100;
    input.value = item.text;
    const resize = () => { input.style.width = Math.max(8, Math.min(42, input.value.length + 1)) + "ch"; };
    resize();
    input.oninput = resize;
    const cancel = document.createElement("button");
    cancel.type = "button";
    cancel.textContent = "Cancel";
    const confirm = document.createElement("button");
    confirm.textContent = "Confirm";
    const finish = () => { form.remove(); edit.focus(); };
    cancel.onclick = finish;
    form.onsubmit = (event) => { event.preventDefault(); updateText(item, input.value); finish(); };
    form.onkeydown = (event) => {
      if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); finish(); }
    };
    form.append(input, cancel, confirm);
    bar.append(form);
    input.focus();
    input.select();
  };
  remove.onclick = () => {
    if (selected()?.ai) {
      editorUi?.beforeChange();
      actions.splice(menu ? Number(menu.value) : index, 1);
      refresh();
      sync();
    }
  };
  share.onclick = async () => {
    const item = selected();
    if (!item) return;
    if (
      typeof browser !== "undefined" &&
      browser.runtime.getBrowserInfo &&
      !(await browser.permissions
        .request({ data_collection: ["personalCommunications"] })
        .catch(() => false))
    )
      return;
    const text = await ask(
      "Share this text for review and improvement for everyone. Remove personal information. Only this text is shared.",
      item.text,
    );
    if (!text?.trim()) return;
    const result = await rpc("feedback", { text: text.trim().slice(0, 400) });
    if (!result.id) {
      document.querySelector("#ai-status").textContent =
        "Feedback could not be submitted";
      return;
    }
    receipt(result.id);
    await chrome.storage.local.set({ [key]: [...ids] });
  };
  if (bar) bar.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    const open = event.target.closest("details[open]");
    if (open) { open.open = false; open.querySelector("summary").focus(); }
  });
  sync();
  return sync;
}
