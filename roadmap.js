/* Career Saathi: general exploration guides, not course-specific eligibility advice. */
(function () {
  'use strict';
  const guides = {
    eng: {
      en: 'Explore the science, mathematics, design or technical skills related to this particular role. Make a small model, observe what happens and improve one part.',
      hi: 'इस काम से जुड़े विज्ञान, गणित, डिज़ाइन या तकनीकी कौशल को समझो। छोटा मॉडल बनाओ, परिणाम देखो और एक चीज़ बेहतर करो।'
    },
    govt: {
      en: 'Learn about public services and the actual duties of this role. Practise communicating clearly and understanding the community; selection rules differ by post.',
      hi: 'सार्वजनिक सेवाओं और इस पद के असली काम को समझो। साफ़ बातचीत और समुदाय को समझने का अभ्यास करो; चयन की शर्तें पद के अनुसार बदलती हैं।'
    },
    it: {
      en: 'Explore the digital tools or computing ideas used in this role. Build a small example, test it, improve it and keep a note of what you learned.',
      hi: 'इस काम में इस्तेमाल होने वाले डिजिटल टूल या कंप्यूटर के विचार समझो। छोटा उदाहरण बनाओ, टेस्ट करो, सुधारो और सीखी बातें लिखो।'
    },
    mgmt: {
      en: 'Practise planning a small task, organising resources, communicating with people and reviewing what worked. Different management roles need different skills.',
      hi: 'छोटे काम की योजना बनाने, संसाधन व्यवस्थित करने, लोगों से बात करने और परिणाम देखने का अभ्यास करो। अलग भूमिकाओं में अलग कौशल काम आते हैं।'
    },
    ops: {
      en: 'Try planning a simple workflow or service. Notice how timing, coordination, customer needs and safety relate to this specific role.',
      hi: 'काम या सेवा का एक छोटा प्लान बनाओ। देखो कि इस भूमिका में समय, तालमेल, लोगों की ज़रूरत और सुरक्षा कैसे काम आते हैं।'
    },
    law: {
      en: 'Explore the duties of this particular role and practise reading carefully, understanding different viewpoints and explaining a decision clearly.',
      hi: 'इस विशेष भूमिका की ज़िम्मेदारियाँ समझो। ध्यान से पढ़ने, अलग नज़रिए समझने और अपना फैसला साफ़ बताने का अभ्यास करो।'
    },
    research: {
      en: 'Practise asking a question, making a simple observation, recording evidence and explaining what it does and does not show. Choose topics related to this role.',
      hi: 'इस भूमिका से जुड़े विषय पर सवाल पूछो, सरल अवलोकन करो, जानकारी लिखो और बताओ उससे क्या पता चलता है और क्या नहीं।'
    },
    trades: {
      en: 'Explore the tools and processes used in this trade through safe demonstrations or simulations. Work with real equipment only with qualified adult supervision and appropriate training.',
      hi: 'सुरक्षित प्रदर्शन या सिमुलेशन से इस काम के औज़ार और तरीके समझो। असली उपकरण केवल योग्य वयस्क की निगरानी और सही प्रशिक्षण के साथ इस्तेमाल करो।'
    }
  };
  const text = {
    en: {
      title:'Career roadmap & learning resources', intro:'A starting roadmap for exploring this career, not a guaranteed or complete route.',
      what:'What is this work?', now:'1. Try it now', build:'2. Build relevant skills', routes:'3. Explore possible study or training routes',
      routesText:'Find this career in NCERT Career Cards, Volume 2, and note the entry pathways. Depending on the specific role, different study or training options may exist. Ask a teacher or counsellor to help compare them.',
      verify:'4. Check the current requirements', verifyText:'Before choosing subjects or applying, check the official institution, examination authority or recruiting organisation. Eligibility, age limits, admissions, fees and available courses can change.',
      where:'Where to learn and check', card:'NCERT Career Cards', cardText:'Open the NCERT guide and select Volume 2. Find this career at the printed page shown below.',
      diksha:'DIKSHA', dikshaText:'Explore school textbooks and learning materials.', skill:'Skill India Digital Hub', skillText:'Search for relevant skill courses and check each course’s details and age requirements.',
      swayam:'SWAYAM', swayamText:'Browse courses; check level, eligibility, dates and any certificate fees.', page:'Printed page',
      sourceNote:'The career description and activity are written for this app. The skill-building ideas are general suggestions; check official sources for each route.'
    },
    hi: {
      title:'करियर रोडमैप और सीखने के स्रोत', intro:'इस करियर को समझने का शुरुआती रास्ता। यह पूरी या पक्की प्रवेश-योजना नहीं है।',
      what:'इस काम में क्या होता है?', now:'1. अभी आज़माओ', build:'2. संबंधित कौशल विकसित करो', routes:'3. पढ़ाई या प्रशिक्षण के रास्ते समझो',
      routesText:'NCERT करियर कार्ड्स भाग 2 में यह करियर खोजो और उसमें दिए प्रवेश के रास्ते देखो। भूमिका के अनुसार पढ़ाई या प्रशिक्षण के अलग विकल्प हो सकते हैं। शिक्षक या काउंसलर के साथ उनकी तुलना करो।',
      verify:'4. मौजूदा शर्तें जाँचो', verifyText:'विषय चुनने या आवेदन करने से पहले संस्थान, परीक्षा प्राधिकरण या भर्ती संस्था की आधिकारिक जानकारी देखो। योग्यता, उम्र, प्रवेश, फीस और उपलब्ध कोर्स बदल सकते हैं।',
      where:'कहाँ सीखें और जानकारी जाँचें', card:'NCERT करियर कार्ड्स', cardText:'NCERT गाइड खोलकर भाग 2 चुनो। नीचे दिए मुद्रित पृष्ठ पर अपना करियर खोजो।',
      diksha:'दीक्षा (DIKSHA)', dikshaText:'स्कूल की किताबें और सीखने की सामग्री देखो।', skill:'स्किल इंडिया डिजिटल हब', skillText:'संबंधित कौशल कोर्स खोजो और हर कोर्स की जानकारी व उम्र की शर्तें जाँचो।',
      swayam:'स्वयं (SWAYAM)', swayamText:'कोर्स देखो; स्तर, पात्रता, तारीखें और सर्टिफिकेट की फीस जाँचो।', page:'मुद्रित पृष्ठ',
      sourceNote:'करियर का विवरण और गतिविधि इस app के लिए लिखे गए हैं। कौशल के सुझाव सामान्य हैं; हर रास्ते की शर्त आधिकारिक स्रोत से जाँचो।'
    }
  };
  const escape = value => String(value == null ? '' : value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const link = (url, label, description) => `<li><a href="${url}" target="_blank" rel="noopener noreferrer">${escape(label)} ↗</a><span>${escape(description)}</span></li>`;
  window.CS_ROADMAP = function (career, language) {
    if (!career || !guides[career.s]) return '';
    const l = language === 'hi' ? 'hi' : 'en', t = text[l], pick = o => o[l] || o.en;
    const skillIdea = career.n.en === 'Graphic Designer'
      ? (l === 'hi' ? 'टाइपोग्राफी, रंग, लेआउट और दृश्य संचार का अभ्यास करो। अलग-अलग उद्देश्य के लिए कुछ पोस्टर बनाकर भरोसेमंद लोगों से सुझाव लो।' : 'Practise typography, colour, layout and visual communication. Make posters for different purposes and ask trusted people for feedback.')
      : guides[career.s][l];
    return `<details class="roadmap"><summary>${escape(t.title)}</summary><div class="roadmap-content">
      <p class="roadmap-intro">${escape(t.intro)}</p>
      <section><h3>${escape(t.what)}</h3><p>${escape(pick(career.w))}</p></section>
      <ol class="roadmap-stages">
        <li><strong>${escape(t.now)}</strong><p>${escape(pick(career.t.title))}. ${escape(pick(career.t.result))}</p></li>
        <li><strong>${escape(t.build)}</strong><p>${escape(skillIdea)}</p></li>
        <li><strong>${escape(t.routes)}</strong><p>${escape(t.routesText)}</p></li>
        <li><strong>${escape(t.verify)}</strong><p>${escape(t.verifyText)}</p></li>
      </ol>
      <section><h3>${escape(t.where)}</h3><ul class="roadmap-links">
        ${link('https://www.ncert.nic.in/CareerGuide.php?ln=en',t.card,`${t.cardText} ${t.page}: ${career.p}.`)}
        ${link('https://diksha.gov.in/',t.diksha,t.dikshaText)}
        ${link('https://www.skillindiadigital.gov.in/',t.skill,t.skillText)}
        ${link('https://swayam.gov.in/',t.swayam,t.swayamText)}
      </ul></section><p class="roadmap-note">${escape(t.sourceNote)}</p></div></details>`;
  };
}());
