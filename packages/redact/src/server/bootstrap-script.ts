/**
 * Inline client runtime injected into the streamed HTML. Two jobs:
 *
 *  1. Reveal suspense boundaries as their resolved chunks arrive ($RC).
 *  2. Capture interaction events from the moment the shell is visible so the
 *     main bundle can replay them against un-hydrated subtrees ($RE_q buffer).
 *
 * Wire format:
 *   Fallback:  <!--$?ID--><div id="B:ID">fallback</div><!--/$-->
 *   Resolved:  emits <div hidden id="S:ID">real</div><script>$RC(ID)</script>
 *              which splices real into place and rewrites the comment to <!--$ID-->.
 *              The fallback div is visible (it's the user-visible loading
 *              state); only the resolved-content staging div is `hidden`
 *              before $RC moves its children inline.
 *
 * Client hydration calls $RH(ID, cb) to register a callback invoked once the
 * boundary has been revealed (or immediately, if it was already revealed).
 * The returned function cancels the reveal if the client finishes first.
 * The client commits primary nodes beside the fallback wrapper. Drop that
 * wrapper as a unit so pending reveals inside the old fallback retire too.
 * The callback stays on the wrapper, so detached fallbacks cannot retain
 * their nested callbacks through the bootstrap runtime. A late chunk can
 * still carry styles used by the client's primary content. A custom element
 * can synchronously commit client content while a reveal moves server nodes.
 * In that case remove only server nodes this reveal already inserted.
 *
 * Early-event buffering: before the main bundle is parsed, we attach capture
 * listeners for a small set of interactive events and push them into a buffer.
 * The bundle drains and replays them via the replay code in @tanstack/redact/dom.
 */
import { escapeAttr } from './escape'

export const BOUNDARY_REVEAL_RUNTIME =
  `(function(){` +
    `var r=new Map;` +
    `function place(n,v){` +
      `var a=document.head.querySelectorAll('link[rel="stylesheet"][data-precedence],style[data-precedence]'),t=a.length?a[a.length-1]:null,p=t;` +
      `for(var k=0;k<a.length;k++){if(a[k].getAttribute("data-precedence")===v)p=a[k];else if(p!==t)break}` +
      `document.head.insertBefore(n,p?p.nextSibling:document.head.firstChild);` +
    `}` +
    `function load(n,e){return new Promise(function(y,x){n.onload=function(){e.p=null;y()};n.onerror=function(){e.p=null;x()}})}` +
    `window.$RH=function(i,f){` +
      `var b=document.getElementById("B:"+i);if(!b){f();return}` +
      `var m=b.previousSibling;b.$RH=f;return function(retire){if(b.$RH!==f)return;` +
        `if(!retire){delete b.$RH;return}b.$RH=null;` +
        `if(m&&m.nodeType===8)m.data="$"+i;` +
        `b.remove()};` +
    `};` +
    `window.$RC=function(i,style){` +
      `var s=document.getElementById("S:"+i);` +
      // A retired boundary can still carry styles used by the client content.
      `if(!s)return;if(!style&&!document.getElementById("B:"+i)){s.remove();return}` +
      `var a=document.querySelectorAll('body link[rel="stylesheet"][data-precedence],body style[data-precedence]');` +
      `for(var j=0;j<a.length;j++){` +
        `var n=a[j];if(n.getAttribute("media")==="not all")n.removeAttribute("media");place(n,n.getAttribute("data-precedence"));` +
      `}` +
      `var b=document.getElementById("B:"+i);if(!b){s.remove();return}var m=b.previousSibling,p=b.parentNode,a=[];` +
      `for(var n of Array.from(s.childNodes)){if(b.parentNode!==p)break;if(n.parentNode===s){a.push(n);b.before(n)}}` +
      `s.remove();var lost=b.parentNode!==p;b.remove();` +
      `if(lost||b.$RH===null){a.forEach(n=>n.parentNode===p&&n.remove());return}` +
      `if(m&&m.nodeType===8)m.data="$"+i;` +
      `if(b.$RH){var f=b.$RH;delete b.$RH;f()}` +
    `};` +
    `window.$RL=function(i,d,style){` +
      `var w=[];for(var j=0;j<d.length;j++){` +
        `var a=d[j],e=r.get(a[0]);if(!e){` +
          `var n=null,l=document.querySelectorAll('link[rel="stylesheet"]');for(var k=0;k<l.length;k++)if(l[k].getAttribute("href")===a[0]){n=l[k];break}` +
          `e={n:n,p:null};r.set(a[0],e);if(!n){` +
            `n=e.n=document.createElement("link");n.rel="stylesheet";n.href=a[0];n.setAttribute("data-precedence",a[1]);` +
            `for(var k=2;k<a.length;k+=2)n.setAttribute(a[k],a[k+1]);` +
            `e.p=load(n,e);place(n,a[1]);` +
          `}` +
        `}` +
        `var m=e.n.getAttribute("media");if(e.p&&(!m||matchMedia(m).matches))w.push(e.p);` +
      `}` +
      `Promise.all(w).then(function(){$RC(i,style)},function(){$RB(i,1,style)});` +
    `};` +
    `window.$RB=function(i,e,style){` +
      `var b=document.getElementById("B:"+i);if(!b){$RC(i,style);return}` +
      `var m=b.previousSibling;if(m&&m.nodeType===8)m.data=(e?"$E":"$!")+i;` +
      `b.removeAttribute("id");if(b.$RH){var f=b.$RH;delete b.$RH;f()}` +
    `};` +
    `var q=[];window.$RE_q=q;` +
    `var evs=["click","submit","input","change","keydown"];` +
    `function h(e){q.push([e.type,e.target,e.timeStamp])}` +
    `for(var j=0;j<evs.length;j++)document.addEventListener(evs[j],h,true);` +
    `window.$RE_stop=function(){for(var j=0;j<evs.length;j++)document.removeEventListener(evs[j],h,true)};` +
  `})();`

export function injectBootstrapScript(nonce?: string): string {
  const n = nonce ? ` nonce="${escapeAttr(nonce)}"` : ''
  return `<script${n}>${BOUNDARY_REVEAL_RUNTIME}</script>`
}

export function revealScript(id: number, nonce?: string, styles?: string[][], inline = false): string {
  const n = nonce ? ` nonce="${escapeAttr(nonce)}"` : ''
  const lateStyle = inline ? ',1' : ''
  return `<script${n}>${styles?.length ? `$RL(${id},${JSON.stringify(styles).replace(/</g, '\\u003c')}${lateStyle})` : `$RC(${id}${lateStyle})`}</script>`
}
