/* Local-only Career Saathi guidance. No scores, personal identifiers or network calls. */
(function (root) {
  'use strict';
  const source = { ncert: 'https://www.ncert.nic.in/CareerGuide.php?ln=en', nqr: 'https://nqr.gov.in/', nid: 'https://admissions.nid.edu/', dgt: 'https://dgt.gov.in/cts-details', nptel: 'https://nptel.ac.in/' };
  const roles = {
    design: {
      label: ['Graphic design', 'ग्राफ़िक डिज़ाइन'],
      work: ['Organise text and visuals so a viewer can quickly understand what to do.', 'टेक्स्ट और चित्र ऐसे लगाना कि देखने वाले को बात और अगला कदम तुरंत समझ आए।'],
      route: ['Explore visual communication or a design degree after Class 12. Compare a local diploma or a portfolio-first route before paying for a course.', 'बारहवीं के बाद विज़ुअल कम्युनिकेशन या डिज़ाइन डिग्री देखें। पैसे देने से पहले डिप्लोमा या पोर्टफ़ोलियो से शुरुआत की तुलना करें।'],
      check: ['Compare course duration, software/materials costs, and portfolio or entrance requirements.', 'कोर्स की अवधि, सॉफ़्टवेयर व सामग्री का खर्च और पोर्टफ़ोलियो या प्रवेश की शर्तें देखें।'],
      link: source.nid, linkLabel: 'NID Admissions'
    },
    data: {
      label: ['Data analysis', 'डेटा विश्लेषण'],
      work: ['Clean small tables, check what is missing, and explain what the numbers do and do not support.', 'छोटी तालिकाएँ साफ़ करना, छूटी जानकारी देखना और संख्याओं का मतलब व सीमाएँ समझाना।'],
      route: ['Compare statistics, economics or computing courses after Class 12. Start with spreadsheets and a simple project before committing to a programme.', 'बारहवीं के बाद सांख्यिकी, अर्थशास्त्र या कंप्यूटिंग के कोर्स देखें। पहले स्प्रेडशीट का छोटा प्रोजेक्ट करें।'],
      check: ['Check each college’s maths requirements and whether its programme includes statistics and real projects.', 'हर कॉलेज की गणित की शर्त और कोर्स में सांख्यिकी व प्रोजेक्ट हैं या नहीं, जाँचें।'],
      link: source.ncert, linkLabel: 'NCERT Career Cards'
    },
    web: {
      label: ['Web development', 'वेब डेवलपमेंट'],
      work: ['Build and fix web pages, test them on phones, and make them easy for people to use.', 'वेब पेज बनाना और सुधारना, फ़ोन पर जाँचना और उन्हें इस्तेमाल में आसान बनाना।'],
      route: ['Compare a computing degree such as BCA with a recognised diploma where offered. Try building one page before deciding.', 'बीसीए जैसी कंप्यूटिंग डिग्री और उपलब्ध मान्य डिप्लोमा की तुलना करें। फ़ैसले से पहले एक पेज बनाएँ।'],
      check: ['Verify course recognition, entry subjects, total cost and access to a computer or lab.', 'मान्यता, प्रवेश के विषय, कुल खर्च और कंप्यूटर या लैब की सुविधा जाँचें।'],
      link: source.nptel, linkLabel: 'NPTEL'
    },
    electrical: {
      label: ['Electrician', 'इलेक्ट्रीशियन'],
      work: ['Read diagrams and inspect or maintain electrical equipment under proper supervision.', 'डायग्राम पढ़ना और सही निगरानी में बिजली के उपकरण जाँचना या उनकी देखभाल करना।'],
      route: ['Compare the Electrician ITI trade with an electrical polytechnic route where available. Start with diagrams; never practise on live wiring.', 'आईटीआई इलेक्ट्रीशियन ट्रेड और उपलब्ध इलेक्ट्रिकल पॉलीटेक्निक की तुलना करें। डायग्राम से शुरू करें; चालू वायरिंग पर अभ्यास न करें।'],
      check: ['Verify the state and institute’s latest eligibility, trade recognition, fees and apprenticeship pathways.', 'राज्य और संस्थान की नवीनतम पात्रता, ट्रेड की मान्यता, फ़ीस और अप्रेंटिसशिप देखें।'],
      link: source.dgt, linkLabel: 'DGT Craftsmen Training Scheme'
    }
  };
  const preference = {
    first: ['My first career', 'पहला करियर'], second: ['My second career', 'दूसरा करियर'],
    both: ['Both', 'दोनों'], unsure: ['Not sure yet', 'अभी तय नहीं']
  };
  const constraints = {
    subjects: {label:['Subjects and eligibility','विषय और पात्रता'], hint:['Find the official admission notice for both routes. Compare required subjects for your admission year.','दोनों के आधिकारिक प्रवेश नोटिस देखें। अपने प्रवेश वर्ष के ज़रूरी विषयों की तुलना करें।']},
    cost: {label:['Total cost','कुल खर्च'], hint:['Ask for tuition, exams, equipment and travel costs. Check scholarships separately and don’t assume advertised fees are the total.','ट्यूशन, परीक्षा, उपकरण और यात्रा का खर्च पूछें। छात्रवृत्ति अलग से देखें और विज्ञापन की फ़ीस को कुल न मानें।']},
    time: {label:['Time and travel','समय और यात्रा'], hint:['Compare course length, commute and class hours. Ask how much practice can be done with the tools you already have.','कोर्स की अवधि, आने-जाने और कक्षा का समय मिलाएँ। पूछें कि मौजूदा साधनों से कितना अभ्यास हो सकता है।']},
    language: {label:['Language and support','भाषा और मदद'], hint:['Ask what language is used for teaching and exams. Find a sample lesson before committing.','पढ़ाई और परीक्षा की भाषा पूछें। फ़ैसले से पहले नमूना क्लास देखें।']}
  };
  const nextSteps = {
    mission: ['Do one free task and note what made me curious.', 'एक मुफ़्त काम करूँगा और लिखूँगा कि किस चीज़ ने उत्सुक किया।'],
    lesson: ['Try one free beginner lesson and make a small sample.', 'एक मुफ़्त शुरुआती पाठ लेकर छोटा नमूना बनाऊँगा।'],
    verify: ['Check one official course notice and write down the costs and requirements.', 'एक आधिकारिक कोर्स नोटिस से खर्च और शर्तें लिखूँगा।'],
    ask: ['Ask a teacher or someone in the field what a normal workday looks like.', 'किसी शिक्षक या इस क्षेत्र के व्यक्ति से पूछूँगा कि आम काम का दिन कैसा होता है।']
  };
  const own = (obj,k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(obj,k);
  const key = 'cs.guidance.v1';
  const defaults = {first:'design',second:'data',enjoy:'unsure',practice:'unsure',constraint:'subjects',next:'mission'};
  function validate(v) {
    return !!(v && own(roles,v.first) && own(roles,v.second) && v.first!==v.second &&
       own(preference,v.enjoy) && own(preference,v.practice) && own(constraints,v.constraint) && own(nextSteps,v.next));
  }
  function clean(v) {
    return validate(v) ? Object.fromEntries(Object.keys(defaults).map(k=>[k,v[k]])) : null;
  }
  function read(storage) { try { return clean(JSON.parse(storage.getItem(key)||'null')); } catch { return null; } }
  function brief(v, hi) {
    const x = clean(v); if (!x) return '';
    const i=hi?1:0;
    const choice=p=>['first','second'].includes(p)?roles[x[p]].label[i]:preference[p][i];
    return (hi?['मेरी करियर बातचीत','मैं इन दो रास्तों की तुलना कर रहा हूँ: ','कौन-सा काम फिर आज़माना है: ','कठिन, पर अभ्यास योग्य: ','पहले क्या जाँचना है: ','अगले सात दिनों में: ','मेरा सवाल: इस छोटे कदम के बाद हम फिर कब बात करें?']:
      ['My career conversation','I am comparing: ','Work I might try again: ','Hard but worth practising: ','What I need to verify first: ','My next seven days: ','My question: When can we talk again after I try this?']).map((t,j)=>t+(['',roles[x.first].label[i]+' / '+roles[x.second].label[i],choice(x.enjoy),choice(x.practice),constraints[x.constraint].label[i],nextSteps[x.next][i],''][j])).join('\n');
  }
  const api={roles,preference,constraints,nextSteps,key,defaults,validate,clean,read,brief};
  if (typeof module !== 'undefined') module.exports=api; else root.CareerGuidance=api;
})(typeof globalThis === 'undefined' ? this : globalThis);
