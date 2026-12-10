import { buildPageMetadata } from '@/lib/seo';
export const metadata=buildPageMetadata({title:'Google sign-in and Drive',description:'Sign in to SnapDrop and save to Google Drive.',path:'/docs/oauth'});
export default function OAuthDocsPage(){
 return <section className="section-block"><h1>Sign in to SnapDrop</h1><p>Open the extension, choose Sign in with Google, and select your account. Capture and Record appear after sign-in.</p><h2>Save to Drive</h2><p>Choose Save to Drive in the editor. Google asks for access to files you create or explicitly select. Choose the same account you used for SnapDrop. Use Choose existing folder to open Google Picker.</p><p>The publisher configures OAuth and AI for the store build. You can download your work locally after signing in.</p></section>;
}
