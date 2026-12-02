/* =====================================================================
   V137 · GENZ hero chat · "Mom" answers what visitors type
   Two brains:
   1) the built-in one below (always there): it knows the app's features and the FAQ, and has a funny Mom / Amma
      reply for everyday topics (food, exams, work, cricket, the gym...). Nothing typed leaves the browser.
   2) an AI one (Gemini or any other model), only when FLAGS.chat is true AND our own server has POST <api>/chat.
      The AI key lives on our server, never in this page. If the server is slow or says no, the built-in brain
      answers instead. The briefing the AI gets is in versions/MOM-CHAT-BRIEF-V137.txt.
   Rules for every reply: never say the app is "free", no prices, no ₹ rewards, no promises the app can't keep
   (no horoscope matching, no "verified" badges, no compatibility scores), no personal data asked.
   ===================================================================== */
(function () {
  'use strict';
  var turn = {};                                   /* rotates the variants of each answer */
  function one(key, list) { var i = turn[key] || 0; turn[key] = i + 1; return list[i % list.length]; }

  /* each topic: [name, pattern, function(p) -> list of replies]. p = the regional pack (p.mom, p.addr, p.aunty, ...) */
  var T = [
    /* ---- serious first: someone who is not okay gets a kind answer, never a joke ---- */
    ['care', /\b(suicid\w*|kill myself|end my life|self[- ]?harm|want to die|hurt myself)\b/i, function (p) { return [
      'I’m here, ' + p.addr + '. Please talk to someone you trust right now. In India you can call Tele-MANAS on 14416, any time. You matter more than any rishta.']; }],
    ['sad', /\b(sad|lonely|alone|depress\w*|anxious|anxiety|stress\w*|cry|crying|upset|heartbroken|tired of)\b/i, function (p) { return [
      'Come here, ' + p.addr + '. Drink some water, eat something warm, and call a friend today. Shaadi can wait, you can’t. ❤️',
      'Bad days pass, ' + p.addr + '. Even ' + p.aunty + ' had one in 1998. Be kind to yourself today.']; }],
    ['rude', /\b(f+u+c*k+\w*|shit|bitch|bastard|idiot|stupid|chutiya|madarchod|wtf|stfu)\b/i, function (p) { return [
      'Language! Even ' + p.aunty + ' just fainted. Try again, nicely.',
      'Is this how I raised you? Ask properly, ' + p.addr + '.']; }],
    ['bot', /\b(bot|ai|robot|chatgpt|gemini|real person|are you real|human)\b/i, function (p) { return [
      'I’m a chat Mom, not a real one. A very online Mom. For the serious stuff, the FAQ and Support pages have the real answers.']; }],

    /* ---- the app ---- */
    ['how', /\bhow\b.{0,30}\bwork|\b((does|will) (it|this|soulvved|the app) work|what is (this|soulvved)|what\W?s soulvved|explain|process|steps)\b/i, function (p) { return [
      'Simple, ' + p.addr + ': you make your profile, I get my own login. You two talk first. When you both say yes, then the families connect. Not before. Promise.',
      'You meet, you chat, you decide. Only after a double yes do we parents get to meet the other family. Very civilised.']; }],
    ['parents', /\b(when .*(family|families|parents|fam)|proceed to parents|meet (the )?(family|parents)|families? (connect|meet|involved))\b/i, function (p) { return [
      'Only when you both say yes to “Proceed to parents”. Until then it’s just you two. I’m waiting. Patiently. Mostly.']; }],
    ['chats', /\b(read|see|check|spy).{0,20}\b(chat|chats|dm|dms|messages?|texts?)\b|\b(chats?|dms?|messages?) (private|safe)\b/i, function (p) { return [
      'No, ' + p.addr + ', I can’t read your chats. They’re private. I have my own space to talk with the other family.',
      'Your DMs are yours. I only see a simple sign of how a match is going, worked out from when messages are sent, never what they say.']; }],
    ['see', /\b(what (do|can|will) (parents|mom|amma|you|the family|fam) see|parents? (see|view|access)|what.*parents.*see)\b/i, function (p) { return [
      'I see profiles, the suggestions I’ve made, and a simple sign of how each match is going. Not your messages. Sadly.']; }],
    ['login', /\b(login|log in|account|sign ?up|separate|own login|two logins?)\b/i, function (p) { return [
      'You get your login, I get mine. Separate, but the same family. Even ' + p.aunty + '’s family can have one each.',
      'Two logins: one for you, one for me. Other family members can have their own too.']; }],
    ['kids', /\b(sibling|brother|sister|bhai|didi|chechi|akka|anna|chetta|both (kids|children)|more than one child|other kid|two kids)\b/i, function (p) { return [
      'Yes! One parent login can look for more than one son or daughter. Your sibling is next, don’t worry. 😏']; }],
    ['safe', /\b(safe|safety|scam\w*|fake|catfish\w*|fraud|creep\w*|stalk\w*|harass\w*|selfie|verif\w*)\b/i, function (p) { return [
      'Everyone takes a selfie at set-up, checked against their photos. Catfish, who? I read the whole Safety page, ' + p.addr + '.',
      'Selfie check at set-up, warnings before you share contact details, links get checked, and reports are reviewed within 24 hours. I approve.']; }],
    ['call', /\b(call|calls|video call|phone number|my number|contact details?|whatsapp|share number)\b/i, function (p) { return [
      'First call is planned by both of you and happens inside the app, so your number stays private. And it shows the time in both your time zones.',
      'Don’t give your number on day one, ' + p.addr + '! The app even nudges you before you share contact details.']; }],
    ['block', /\b(block|report|pause|hide (my )?profile|break|unmatch)\b/i, function (p) { return [
      'Someone giving you the ick? Block. Report. Done. Reports are reviewed within 24 hours. You can also block a number or pause your profile.']; }],
    ['link', /\b(links?|url|suspicious link)\b/i, function (p) { return ['Sketchy links get checked before you tap. Unlike the forwards in the family group.']; }],
    ['intent', /\b(intent|serious|ready for marriage|casual|time ?pass|timepass|situationship)\b/i, function (p) { return [
      'The app asks how ready you are for marriage, so you meet people who want the same thing. No time pass, ' + p.addr + '.']; }],
    ['meet', /\b(first (date|meeting|meet)|meet (in person|irl)|bring (a )?(friend|someone)|chaperone)\b/i, function (p) { return [
      'You can bring someone along to the first meeting. I volunteer. I’ll sit three tables away. Wearing sunglasses.']; }],
    ['games', /\b(games?|ice ?breaker|play)\b/i, function (p) { return ['There are little games to break the ice. Better than talking about the weather. Or your salary.']; }],
    ['price', /\b(free(?! time)|cost\w*|price\w*|pricing|money|pay|paid|charge\w*|subscription|premium|fees?|rupees|rs\.?|₹)\b/i, function (p) { return [
      'One subscription covers you and your parents. The prices? The team is telling early members first, so get on the waitlist, ' + p.addr + '.',
      'Ask the team, not me. I only know it’s one subscription for the whole family. Very economical. I approve.']; }],
    ['launch', /\b(launch\w*|release|when (is|will).*(app|live|out)|download|play ?store|app ?store|ios|android|available)\b/i, function (p) { return [
      'It’s coming soon! Tap “Get in early” and you’ll hear first. I already joined. Twice.']; }],
    ['join', /\b(join|waitlist|wait list|early access|get in early|register|sign me up)\b/i, function (p) { return [
      'Tap “Get in early” at the top! I’ll wait here. With chai.']; }],
    ['stars', /\b(horoscopes?|kundli|kundali|jathakam|jathagam|jathaka|astrolog\w*|gotra|nakshatra|manglik)\b/i, function (p) { return [
      'The stars are between you and the family, ' + p.addr + '. Soulvved won’t do that part for you. Our panditji is still on WhatsApp though.']; }],
    ['caste', /\b(caste|religion|community|jaathi|jati|sub ?caste)\b/i, function (p) { return [
      'Talk about what matters to you openly with your match, ' + p.addr + '. Honest from day one is the best rishta.']; }],
    ['data', /\b(data|privacy|delete (my )?(account|data)|personal info|information)\b/i, function (p) { return [
      'Your chats stay private and your number stays yours. The Safety & privacy page lists exactly what the site collects. I read it. Twice.']; }],
    ['support', /\b(support|help ?desk|complain\w*|customer care|contact (you|the team|soulvved)|email)\b/i, function (p) { return [
      'The Support page has everything, ' + p.addr + '. Link’s at the bottom of the page.']; }],
    ['who', /\b(who (made|built|are you|is behind)|team|company|founder)\b/i, function (p) { return [
      'A team who got tired of rishta ambushes. Read Our Story, it’s at the top. Very emotional. I cried.']; }],

    /* ---- marriage talk ---- */
    ['wed', /\b(shaadi|marry|married|marriage|wedding|rishta|kalyanam|maduve|pelli|vivah|biodata)\b/i, function (p) { return [p.wed,
      'You choose first, then I bless. That’s the deal. (I’ve already shortlisted caterers.)']; }],
    ['single', /\b(single|no one|nobody likes|forever alone|no match(es)?)\b/i, function (p) { return [
      'Single? Not for long. I have 47 profiles shortlisted. Kidding. You pick, ' + p.addr + '.']; }],
    ['ex', /\b(ex|breakup|break up|broke up|dumped|ghost\w*)\b/i, function (p) { return [
      'Forget them. Their loss. Now eat something.', 'Ghosted? Block, report, move on. And their mother was always strange.']; }],
    ['love', /\b(love|crush|date|dating|cute|girlfriend|boyfriend|gf|bf)\b/i, function (p) { return [
      'Love is fine. Love with the same intent is even better 😌', 'A crush? Tell me everything. Name, job, family, star, height. Just asking.']; }],
    ['age', /\b(too young|too old|age|how old|right age|when should i)\b/i, function (p) { return [
      'When you’re ready. Not when ' + p.aunty + ' says. (But she does ask every week.)']; }],

    /* ---- everyday life, Mom style ---- */
    ['food', /\b(food|eat|ate|eating|hungry|lunch|dinner|breakfast|biryani|pizza|maggi|dosa|idli|chai|coffee|swiggy|zomato|order\w*)\b/i, function (p) { return [p.extra,
      'Ordering again? Home food is waiting, ' + p.addr + '. Also, have you eaten?', 'Biryani again? Okay, but drink water after.']; }],
    ['study', /\b(exam\w*|study\w*|studies|college|marks|result\w*|semester|assignment|cgpa|gpa|neet|jee|upsc)\b/i, function (p) { return [
      'Exams first, shaadi later. ' + p.aunty + '’s son topped. Just saying.', 'Study now, relax later. I’ll make chai at 2 am.']; }],
    ['work', /\b(job|work\w*|office|boss|salary|hike|promotion|meeting|wfh|resign\w*|interview|startup|manager)\b/i, function (p) { return [
      'Don’t overwork, ' + p.addr + '. The boss won’t come to your wedding. Or will he? Invite him.', 'A hike? Then a bigger wedding hall. Kidding. Save it.']; }],
    ['gym', /\b(gym|workout|diet|weight|fat|thin|protein|run\w*|yoga|fitness)\b/i, function (p) { return [
      'Gym is good. But you’re looking thin. Eat.', 'Yoga every morning, ' + p.addr + '. Like me. Sometimes.']; }],
    ['sleep', /\b(sleep\w*|slept|tired|late night|awake|insomnia|nap)\b/i, function (p) { return [
      'Phone down. Lights off. Sleep. Now. Okay, after this message.', 'Up at this hour? Drink warm milk and sleep, ' + p.addr + '.']; }],
    ['phone', /\b(phone|insta\w*|reels?|scroll\w*|social media|youtube|netflix|binge)\b/i, function (p) { return [
      'Enough reels! Your eyes will become square. Ask me something useful.', 'Netflix again? Watch one episode with me. Something with a wedding.']; }],
    ['cricket', /\b(cricket|ipl|kohli|dhoni|rohit|world cup|football|messi|ronaldo)\b/i, function (p) { return [
      'Cricket is not a career, ' + p.addr + '. But okay, who won?', 'Your father is shouting at the TV again. Same match, I think.']; }],
    ['movie', /\b(movie\w*|film\w*|cinema|series|song\w*|music|actor|actress|srk|rajini\w*|mohanlal|mammootty|prabhas|yash)\b/i, function (p) { return [
      'Movies are fine, but real life love also exists, ' + p.addr + '.', 'In my days, the hero just sang a song and the family agreed. Now you need an app. Fine.']; }],
    ['weather', /\b(rain\w*|hot|heat|cold|weather|monsoon|summer|winter|umbrella)\b/i, function (p) { return [
      'Take an umbrella. And a jacket. And come home early.', 'So hot! Drink buttermilk, ' + p.addr + '.']; }],
    ['trip', /\b(trip|travel\w*|goa|vacation|holiday|abroad|visa|flight|usa|uk|canada|dubai)\b/i, function (p) { return [
      'Going on a trip? Send a photo every hour. And of the food.', 'Abroad? Fine. But you come back for the wedding. Any wedding. Cousin’s also fine.']; }],
    ['friends', /\b(friend\w*|party|parties|club\w*|night out|drinks?|beer|hangout)\b/i, function (p) { return [
      'Party? Home by 10. Okay 11. Send location.', 'Your friends are all getting married, ' + p.addr + '. Just an observation.']; }],
    ['money', /\b(shopping|bought|buy|spend\w*|emi|loan|credit card|savings?|invest\w*)\b/i, function (p) { return [
      'Save some money, ' + p.addr + '. Gold is also an investment. Just saying.', 'Another online order? The delivery boy knows our address better than ' + p.aunty + '.']; }],
    ['cook', /\b(cook\w*|recipe|kitchen|make tea|bake)\b/i, function (p) { return ['You cook? Send photo. If it’s Maggi, it doesn’t count.']; }],
    ['pet', /\b(dog|cat|pet|puppy|kitten)\b/i, function (p) { return ['A pet? Okay, but who will feed it when you’re at work? Me. Always me.']; }],
    ['bored', /\b(bored|boring|nothing to do|free time)\b/i, function (p) { return ['Bored? Clean your room. Or join the waitlist. Both are productive.']; }],

    /* ---- small talk ---- */
    ['hi', /\b(hi+|hello|hey+|namaste|vanakkam|namaskara|namaskaram|hai|yo|sup|good (morning|evening|night))\b/i, function (p) { return [p.hi,
      'Hello ' + p.addr + '! Ask me anything about Soulvved. Or about life. I have opinions.']; }],
    ['thanks', /\b(thanks|thank you|thx|ty|love you|ily)\b/i, function (p) { return ['Aww. Love you too, ' + p.addr + '. Now eat something.', 'Anytime. That’s what Moms are for. ❤️']; }],
    ['bye', /\b(bye|ok bye|gtg|good ?night|see you|tata)\b/i, function (p) { return ['Bye! Message when you reach. And join the waitlist.']; }],
    ['no', /^(no+|nope|nah|never|stop|not now|later)\b/i, function (p) { return [
      'Fine. No pressure. (A little pressure.)', 'Ok ' + p.ok + '. “I’d like a little more time” is fine. I read the FAQ.']; }],
    ['yes', /^(yes+|yeah|yep|ok+|okay|sure|haan|ha+|seri|sari|sare)\b/i, function (p) { return ['Good. See, you listen when you want to.', p.ok + '. Now tap “Get in early”.']; }]
  ];
  var ELSE = [
    function (p) { return 'Hmm. Tell me more, ' + p.addr + '. Or ask me how Soulvved works.'; },
    function (p) { return 'Forwarding this to the family group 😄'; },
    function (p) { return 'Ok. Should I ask ' + p.aunty + '? Just kidding.'; },
    function (p) { return 'I didn’t understand, but I agree. Ask me about the app, safety, or what parents can see.'; },
    function (p) { return p.extra; }
  ];

  function reply(text, p) {
    var t = String(text || '');
    for (var i = 0; i < T.length; i++) if (T[i][1].test(t)) return one(T[i][0], T[i][2](p));
    return one('else', ELSE)(p);
  }

  /* the AI brain, through our own server only. Resolves to a reply, or null (then the built-in brain answers). */
  function ask(text, history, region) {
    var F = window.FLAGS || {};
    if (!F.chat || !window.fetch || !window.SOLVVED_API) return Promise.resolve(null);
    var ctl = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (ctl) ctl.abort(); }, 9000);
    return fetch(window.SOLVVED_API + '/chat', {
      method: 'POST', credentials: 'omit', cache: 'no-store', signal: ctl ? ctl.signal : undefined,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: String(text).slice(0, 300), history: history.slice(-8), region: region || 'hi' })
    }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { clearTimeout(t); var s = j && typeof j.reply === 'string' ? j.reply.trim() : ''; return s ? s.slice(0, 400) : null; })
      ['catch'](function () { clearTimeout(t); return null; });
  }

  window.MomChat = { reply: reply, ask: ask };
})();
