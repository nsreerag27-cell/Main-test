/* =====================================================================
   V137 · the waitlist form ("Be an early member"), shared by the home page and every other page.
   Before V137 this code lived in script.js and the form only existed on the home page. Now it is here, and a page
   without the form (How it works, FAQ, Safety, Blog, Support, Our Story, 404) gets the same form added by this file,
   so "Join the waitlist" opens it right there instead of going back to the home page.
   - needs: wl.css on pages other than the home page (the home page styles it with its own CSS)
   - any link to ...#join and any [data-join] button opens it
   ===================================================================== */
(function () {
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
if(!$('#dlg')){   /* not the home page: add the form */
 document.body.insertAdjacentHTML('beforeend',`<dialog id="dlg"><button class="x" aria-label="Close" id="cl">×</button>
 <div id="fm"><h3>Be an early member</h3><p style="color:var(--mute)"><span class="n-only">Join the early members and get first access.</span><span class="g-only">Get first access and early-member pricing.</span></p>
 <form id="f" novalidate><input required name="n" aria-label="Your name" placeholder="Your name" autocomplete="name" maxlength="80"><input required name="e" type="email" aria-label="Email" placeholder="Email" autocomplete="email" maxlength="120">
 <div class="phr"><select name="cc" aria-label="Country code" autocomplete="tel-country-code"><option value="+91" data-iso="in" data-name="India" selected>+91</option><option value="+971" data-iso="ae" data-name="United Arab Emirates">+971</option><option value="+1" data-iso="us" data-name="United States">+1</option><option value="+1" data-iso="ca" data-name="Canada">+1</option><option value="+44" data-iso="gb" data-name="United Kingdom">+44</option><option value="+61" data-iso="au" data-name="Australia">+61</option><option value="+64" data-iso="nz" data-name="New Zealand">+64</option><option value="+65" data-iso="sg" data-name="Singapore">+65</option><option value="+60" data-iso="my" data-name="Malaysia">+60</option><option value="+966" data-iso="sa" data-name="Saudi Arabia">+966</option><option value="+974" data-iso="qa" data-name="Qatar">+974</option><option value="+965" data-iso="kw" data-name="Kuwait">+965</option><option value="+968" data-iso="om" data-name="Oman">+968</option><option value="+973" data-iso="bh" data-name="Bahrain">+973</option><option value="+49" data-iso="de" data-name="Germany">+49</option><option value="+353" data-iso="ie" data-name="Ireland">+353</option><option value="+31" data-iso="nl" data-name="Netherlands">+31</option><option value="+33" data-iso="fr" data-name="France">+33</option><option value="+41" data-iso="ch" data-name="Switzerland">+41</option><option value="+46" data-iso="se" data-name="Sweden">+46</option><option value="+94" data-iso="lk" data-name="Sri Lanka">+94</option><option value="+977" data-iso="np" data-name="Nepal">+977</option><option value="+880" data-iso="bd" data-name="Bangladesh">+880</option><option value="+27" data-iso="za" data-name="South Africa">+27</option><option value="+254" data-iso="ke" data-name="Kenya">+254</option><option value="+81" data-iso="jp" data-name="Japan">+81</option></select><input required name="p" type="tel" inputmode="numeric" aria-label="Mobile number" placeholder="Mobile number" autocomplete="tel-national" maxlength="15"></div><div class="wl-pk"><select name="r" required aria-label="Who is this for?"><option value="" disabled selected>Who's it for?</option><option value="myself">I'm looking for a match</option><option value="child">I'm a parent</option></select><select name="g" required aria-label="Gender" data-n="Gender" data-s="Your gender" data-c="Your child's gender"><option value="" disabled selected>Gender</option><option value="female" data-n="Woman" data-s="Woman" data-c="Daughter">Woman</option><option value="male" data-n="Man" data-s="Man" data-c="Son">Man</option></select></div>
 <p id="fs" role="alert" style="color:#d6336f;margin:8px 0 0;font-size:14px" hidden></p>
 <button class="btn" style="width:100%;margin-top:10px">Join the waitlist</button></form></div>
 <div id="ok" hidden><h3 id="okt"></h3><p id="okp" style="color:var(--mute)"><span class="n-only">You're on the list. We'll be in touch before launch.</span><span class="g-only">You're in. We'll ping you before launch.</span></p><p id="okd" style="color:var(--mute)" hidden><span class="n-only">This number is already signed up. We'll be in touch before launch.</span><span class="g-only">This number's already in. We'll ping you before launch.</span></p></div>
</dialog>`);
 document.body.classList.add('wl-ext');
 /* links to the home page's #join open the form here instead of leaving */
 document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href*="#join"]');if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.button)return;e.preventDefault();a.setAttribute('data-join','');$('#fm').hidden=false;$('#ok').hidden=true;$('#fs').hidden=true;$('#dlg').showModal()});
 if(location.hash==='#join')setTimeout(()=>{$('#fm').hidden=false;$('#ok').hidden=true;$('#fs').hidden=true;$('#dlg').showModal()},300);
}
const d=$('#dlg');$$('[data-join]').forEach(b=>b.onclick=()=>{$('#fm').hidden=false;$('#ok').hidden=true;$('#fs').hidden=true;d.showModal()});
$('#cl').onclick=()=>d.close();d.onclick=e=>{if(e.target==d)d.close()};
/* V129: both questions start empty (a visitor has to pick each one). The gender list follows "Who's it for?":
   "I'm a woman / I'm a man" for yourself, "My daughter / My son" for a parent */
const wlG=()=>{const f=$('#f');if(!f||!f.g)return;const k=f.r.value==='child'?'c':f.r.value==='myself'?'s':'n';[...f.g.options].forEach(o=>{o.textContent=o.value?o.dataset[k]:f.g.dataset[k]});f.g.setAttribute('aria-label',f.g.dataset[k])};
$('#f').addEventListener('change',e=>{if(e.target.name==='r'){e.target.form.g.value='';wlG()}});wlG();   /* a new answer clears the gender: it is picked again for the right person */
/* V129: our own open list for the form's dropdowns (country code, "Who's it for?", gender), drawn in the field's own
   design (it copies the field's colours, border, corners and font, so it matches Light, Dark and GenZ). The real
   <select> stays in place for the value, the checks and screen readers; only the browser's grey list is replaced.
   Country codes show flag + country + code in the list, and flag + code in the field. */
(()=>{const dlg=$('#dlg'),f=$('#f');if(!dlg||!f)return;
 const FL=iso=>'https://cdn.jsdelivr.net/npm/flag-icons@7.2.3/flags/4x3/'+iso+'.svg';
 const flag=()=>{const o=f.cc.selectedOptions[0];if(o&&o.dataset.iso)f.cc.style.setProperty('--flag','url("'+FL(o.dataset.iso)+'")')};
 f.cc.addEventListener('change',flag);flag();
 let pan=null,cur=null,act=-1,rows=[],typed='',typT=0;
 const opts=s=>[...s.options];
 function mark(i){rows.forEach((r,j)=>r&&r.classList.toggle('on',j===i));act=i;const r=rows[i];if(r){const t=r.offsetTop,b=t+r.offsetHeight;if(t<pan.scrollTop+6)pan.scrollTop=t-6;else if(b>pan.scrollTop+pan.clientHeight-6)pan.scrollTop=b-pan.clientHeight+6;cur.setAttribute('aria-activedescendant',r.id)}}
 function step(d){const L=rows.length;let i=act;for(let k=0;k<L;k++){i=(i+d+L)%L;if(rows[i])return mark(i)}}
 function close(back){if(!pan)return;try{pan.hidePopover&&pan.hidePopover()}catch(e){}pan.remove();pan=null;const s=cur;cur=null;s.setAttribute('aria-expanded','false');s.removeAttribute('aria-activedescendant');if(back)s.focus()}
 function pick(i){const s=cur;s.selectedIndex=i;close(true);s.dispatchEvent(new Event('change',{bubbles:true}))}
 function open(s){close();cur=s;const cs=getComputedStyle(s),tx=getComputedStyle(f.n).color,r=s.getBoundingClientRect(),cc=s===f.cc;
  pan=document.createElement('div');pan.className='csel';pan.id='csel';pan.setAttribute('role','listbox');pan.setAttribute('aria-label',s.getAttribute('aria-label')||'');
  pan.style.cssText='--cb:'+cs.backgroundColor+';--ct:'+tx+';--cbd:'+cs.borderTopWidth+' solid '+cs.borderTopColor+';--cr:'+cs.borderTopLeftRadius+';font-family:'+cs.fontFamily+';font-size:'+cs.fontSize;
  rows=opts(s).map((o,i)=>{const d=document.createElement('div');d.id='csel-'+i;
   if(!o.value){d.className='ph';d.textContent=o.textContent;pan.appendChild(d);return null}
   d.setAttribute('role','option');d.setAttribute('aria-selected',String(i===s.selectedIndex&&!!s.value));
   if(cc){d.innerHTML='<img alt="" width="20" height="15" src="'+FL(o.dataset.iso)+'"><span></span><b class="cd"></b>';d.children[1].textContent=o.dataset.name;d.children[2].textContent=o.value;d.dataset.k=o.dataset.name.toLowerCase()}
   else{d.textContent=o.textContent;d.dataset.k=o.textContent.toLowerCase()}
   d.addEventListener('pointerdown',e=>e.preventDefault());d.addEventListener('click',()=>pick(i));d.addEventListener('pointermove',()=>{if(act!==i)mark(i)});
   pan.appendChild(d);return d});
  dlg.appendChild(pan);if(pan.showPopover){pan.popover='manual';pan.showPopover()}   /* inside the form (the page outside an open form can't be clicked), on its own top layer */
  /* place it under the field (or above it when there is more room there), never past the screen edge */
  const w=Math.min(innerWidth-16,Math.max(r.width,cc?320:0)),below=innerHeight-r.bottom-12,above=r.top-12,up=below<220&&above>below;
  pan.style.width=w+'px';pan.style.left=Math.max(8,Math.min(r.left,innerWidth-w-8))+'px';pan.style.maxHeight=Math.min(300,up?above:below)+'px';
  if(up){pan.style.bottom=(innerHeight-r.top+6)+'px';pan.classList.add('up')}else pan.style.top=(r.bottom+6)+'px';
  s.setAttribute('aria-expanded','true');s.setAttribute('aria-controls','csel');
  const si=s.value?s.selectedIndex:-1;if(si>=0&&rows[si])mark(si);else{act=-1;step(1)}}
 [f.cc,f.r,f.g].forEach(s=>{if(!s)return;s.setAttribute('aria-haspopup','listbox');s.setAttribute('aria-expanded','false');
  const tog=e=>{e.preventDefault();if(cur===s){close(true);return}s.focus();open(s)};
  s.addEventListener('mousedown',tog);s.addEventListener('touchstart',tog,{passive:false});
  s.addEventListener('keydown',e=>{const k=e.key;
   if(cur!==s){if(k===' '||k==='Enter'||k==='ArrowDown'||k==='ArrowUp'||(e.altKey&&k==='ArrowDown')){e.preventDefault();open(s)}return}
   if(k==='ArrowDown'||k==='ArrowUp'){e.preventDefault();step(k==='ArrowDown'?1:-1)}
   else if(k==='Home'||k==='End'){e.preventDefault();act=k==='Home'?-1:rows.length;step(k==='Home'?1:-1)}
   else if(k==='Enter'||k===' '){e.preventDefault();if(rows[act])pick(act)}
   else if(k==='Escape'){e.preventDefault();e.stopPropagation();close(true)}
   else if(k==='Tab'){close(false)}
   else if(k.length===1&&/\S/.test(k)){e.preventDefault();clearTimeout(typT);typed+=k.toLowerCase();typT=setTimeout(()=>typed='',700);
    const i=rows.findIndex(r=>r&&r.dataset.k.startsWith(typed));if(i>=0)mark(i)}});
  s.addEventListener('blur',()=>{setTimeout(()=>{if(cur===s&&document.activeElement!==s)close(false)},0)})});
 dlg.addEventListener('cancel',e=>{if(pan){e.preventDefault();close(true)}});
 document.addEventListener('pointerdown',e=>{if(pan&&!pan.contains(e.target)&&e.target!==cur)close(false)},true);
 dlg.addEventListener('scroll',e=>{if(pan&&!pan.contains(e.target))close(false)},true);addEventListener('resize',()=>close(false));dlg.addEventListener('close',()=>close(false));
})();
$('#f').onsubmit = async e => {
  e.preventDefault();
  const f = e.target;
  const nm = f.n.value.trim().replace(/\s+/g, ' ');
  const em = f.e.value.trim();
  const fs = $('#fs');

  const cc = f.cc.value;
  const co = f.cc.selectedOptions[0] || {};
  const iso = co.dataset ? co.dataset.iso : '';
  /* V129: each country's real mobile numbers (length and first digits, from the national numbering plans),
     written without the country code and without a leading 0. All stay within the 15-digit world limit. */
  const MOB = {
    in: [/^[6-9]\d{9}$/, '10'], ae: [/^5\d{8}$/, '9'], us: [/^[2-9]\d{2}[2-9]\d{6}$/, '10'], ca: [/^[2-9]\d{2}[2-9]\d{6}$/, '10'],
    gb: [/^7\d{9}$/, '10'], au: [/^4\d{8}$/, '9'], nz: [/^2\d{7,9}$/, '8 to 10'], sg: [/^[89]\d{7}$/, '8'],
    my: [/^1\d{8,9}$/, '9 or 10'], sa: [/^5\d{8}$/, '9'], qa: [/^[3567]\d{7}$/, '8'], kw: [/^[4569]\d{7}$/, '8'],
    om: [/^[79]\d{7}$/, '8'], bh: [/^[36]\d{7}$/, '8'], de: [/^1[5-7]\d{8,9}$/, '10 or 11'], ie: [/^8\d{8}$/, '9'],
    nl: [/^6\d{8}$/, '9'], fr: [/^[67]\d{8}$/, '9'], ch: [/^7\d{8}$/, '9'], se: [/^7\d{8}$/, '9'],
    lk: [/^7\d{8}$/, '9'], np: [/^9[678]\d{8}$/, '10'], bd: [/^1[3-9]\d{8}$/, '10'], za: [/^[678]\d{8}$/, '9'],
    ke: [/^[17]\d{8}$/, '9'], jp: [/^[789]0\d{8}$/, '10']
  };
  /* spaces, dashes, brackets and dots are ignored, as on the server; a typed country code or leading 0 is
     dropped when what is left is a valid mobile number for the chosen country */
  const raw = f.p.value.replace(/[\s\-().]/g, '');
  const rule = MOB[iso];
  const code = cc.slice(1);
  const tries = [raw, raw.replace(/^0+/, ''), raw.replace(new RegExp('^(\\+|00)?' + code), '').replace(/^0+/, '')];
  const ph = rule
    ? (tries.find(x => rule[0].test(x)) || '')
    : (/^\d{6,}$/.test(tries[1]) && code.length + tries[1].length <= 15 ? tries[1] : '');
  const okp = !!ph;

  /* V129: the same email rules the server uses (no leading, trailing or double dots, no commas or spaces,
     a real-looking domain ending in letters), so no address is turned away later with a vague error */
  const okEmail = (() => {
    const m = em.match(/^([^@\s]+)@([^@\s]+)$/);
    if (!m || m[1].length > 64 || m[2].length > 253) return false;
    return /^[A-Za-z0-9!#$%&'*+\/=?^_`{|}~-]+(\.[A-Za-z0-9!#$%&'*+\/=?^_`{|}~-]+)*$/.test(m[1])
      && /^(?:[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?\.)+[A-Za-z]{2,}$/.test(m[2]);
  })();

  const gd = f.g.value;   /* 'female' or 'male' (V129: the backend now requires it) */
  const bad = !nm
    ? 'Please enter your name.'
    : !okEmail
      ? 'Please enter a valid email address.'
      : !okp
        ? (rule
            ? 'Please enter a valid mobile number for ' + (/^(us|gb|ae|nl)$/.test(iso) ? 'the ' : '') + co.dataset.name + ' (' + rule[1] + ' digits).'
            : 'Please enter a valid mobile number.')
        : !f.r.value
          ? "Please choose who it's for."
          : !gd
            ? (f.r.value === 'child' ? 'Please choose daughter or son.' : 'Please choose woman or man.')
            : '';

  if (bad) {
    fs.textContent = bad;
    fs.hidden = false;
    (!nm ? f.n : bad.includes('email') ? f.e : !okp ? f.p : !f.r.value ? f.r : f.g).focus();
    return;
  }

  const btn = f.querySelector('button');
  /* V131: errors are said in plain words, keep what the visitor typed, and offer one next step */
  const say = (msg, kind, help) => {
    fs.textContent = msg;
    if (help) {
      const a = document.createElement('a');
      a.href = 'support.html'; a.textContent = 'contact support';
      a.style.cssText = 'color:inherit;font-weight:600;text-decoration:underline';
      fs.append(' Still stuck? ', a, '.');
    }
    fs.hidden = false;
    window.svEvent && svEvent('waitlist_error', { type: kind });
    window.GzSfx && GzSfx.fail();   /* V137 r16: soft low tone (Normal mode) */
  };
  if (navigator.onLine === false) {
    say("You seem to be offline. Your details are still here, so tap the button again once you're connected.", 'offline');
    return;
  }
  btn.disabled = true;
  btn.textContent = 'Joining…';
  fs.hidden = true;
  let failed = false;
  const ctl = window.AbortController ? new AbortController() : null;
  const tmr = ctl && setTimeout(() => ctl.abort(), 15000);   /* never spin for ever: give up after 15 s */

  try {
    const response = await fetch('https://api.soulvved.com/waitlist', {
      signal: ctl ? ctl.signal : undefined,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        name: nm,
        email: em,
        phone: cc + ph,
        profile_for: f.r.value === 'child' ? 'CHILD' : 'SELF',
        gender: gd
      })
    });

    /* V129: a number that is already signed up comes back as "You are already on the waitlist" (or 409 when two
       sign-ups race); show "You're already on the list" instead of "Welcome" */
    const data = await response.json().catch(() => ({}));
    const dup = response.status === 409 || /already/i.test((data && (data.message || data.detail)) || '');
    if (!response.ok && !dup) {
      /* V129: when the server rejects a detail (422), say which one and go to it */
      if (response.status === 422 && Array.isArray(data && data.detail) && data.detail.length) {
        const fld = String(((data.detail[0] || {}).loc || []).slice(-1)[0] || '');
        const MSG = {
          name: 'Please check your name (up to 80 characters).',
          email: 'Please check your email address.',
          phone: 'Please check your mobile number and country code.',
          profile_for: "Please choose who it's for.",
          gender: 'Please choose the gender.'
        };
        const er = new Error(MSG[fld] || 'Please check your details and try again.');
        er.field = { name: 'n', email: 'e', phone: 'p', profile_for: 'r', gender: 'g' }[fld];
        throw er;
      }
      if (response.status === 429) {
        const er = new Error('Too many tries. Please wait a minute and try again.');
        er.kind = 'too_many'; throw er;
      }
      if (response.status >= 500) {
        const er = new Error("Our server is busy right now. Your details are still here, so please try again in a minute.");
        er.kind = 'server_busy'; er.help = true; throw er;
      }
      throw new Error('We could not join the waitlist right now. Please try again.');
    }

    window.svEvent && svEvent('generate_lead', {
      method: 'early_member'
    });

    $('#okt').textContent = dup ? "You're already on the list" : 'Welcome, ' + nm.split(' ')[0] + '!';
    $('#okp').hidden = dup;
    $('#okd').hidden = !dup;
    $('#fm').hidden = true;
    $('#ok').hidden = false;
    window.GzSfx && GzSfx.success();   /* V137 r16: calm success tone (Normal mode) */
  } catch (err) {
    failed = true;
    if (err.name === 'AbortError') {
      say('This is taking longer than usual. Your details are still here, so please tap Try again.', 'timeout', true);
    } else if (err instanceof TypeError) {
      navigator.onLine === false
        ? say("You seem to be offline. Your details are still here, so tap Try again once you're connected.", 'offline')
        : say("We couldn't reach our server. Please check your connection and tap Try again.", 'no_connection', true);
    } else {
      say(err.message, err.kind || (err.field ? 'check_field' : 'other'), err.help);
    }
    if (err.field && f[err.field]) f[err.field].focus();
  } finally {
    if (tmr) clearTimeout(tmr);
    btn.disabled = false;
    btn.textContent = failed ? 'Try again' : 'Join the waitlist';
  }
};
})();
