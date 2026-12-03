import { readFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ArrowLeft, Award, BatteryFull, Bell, BookOpen, CalendarDays, Check, CheckCheck, ChevronRight, CircleUserRound, ClipboardCheck, Clock3, CreditCard, FileText, Flag, GraduationCap, Grid2X2, ListChecks, MapPin, Navigation, Play, Signal, Ticket, Users, Wifi, Wrench } from 'lucide-react';
import sharp from 'sharp';

const icon = (shape, size = 18) => renderToStaticMarkup(createElement(shape, {size, strokeWidth:1.8}));
const encoded = async file => (await readFile(file)).toString('base64');
const font = await encoded('node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2');
const coursePhoto = await encoded('src/assets/images/programs/training.webp');

function row(shape, title, note, value = '') {
  return `<div class="row"><i>${icon(shape)}</i><div><b>${title}</b><small>${note}</small></div><strong>${value || icon(ChevronRight,15)}</strong></div>`;
}
function panel(label, title, note, glyph) {
  return `<div class="panel"><small>${label}</small><h2>${title}</h2><p>${note}</p><i>${icon(glyph,62)}</i></div>`;
}
function detail(label, value) {
  return `<div class="line"><span>${label}</span><b>${value}</b></div>`;
}
function week(active) {
  return '<div class="week">'+['M','T','W','T','F'].map((day,i)=>
    `<div class="${i===active?'chosen':''}"><small>${day}</small><b>${7+i}</b></div>`).join('')+'</div>';
}

const mockups = [
  {
    id:'school', colors:['#9cbba8','#d4e2cc','#175940','#dfefdd'], nav:[[Grid2X2,'Overview'],[FileText,'Reports'],[Bell,'Notices']],
    screens:[
      ['Family portal','My children',
        `<div class="student"><span>TA</span><div><b>Tomi A.</b><small>Junior secondary · JS2</small></div></div>`+
        panel('ACADEMIC RECORD','Term report','Second term · Published',GraduationCap)+
        '<h3>School updates</h3>'+row(FileText,'Results available','View this term’s subjects')+row(CalendarDays,'Family meeting','Friday · 10:00 am'),0],
      ['Tomi A. · JS2','Term report',
        '<div class="score"><small>SECOND TERM AVERAGE</small><h2>84<span>%</span></h2><p>Across six subjects</p></div><h3>Subject results</h3>'+
        detail('Mathematics','88 / 100')+detail('English language','82 / 100')+detail('Basic science','86 / 100')+
        '<div class="action">Open full report</div>',1],
    ],
  },
  {
    id:'clinics', colors:['#8fb9cc','#dbeff0','#19516e','#ddf0f5'], nav:[[CalendarDays,'Visits'],[Bell,'Updates'],[CircleUserRound,'Profile']],
    screens:[
      ['Patient portal','My visits',
        '<div class="dateline">APRIL · THIS WEEK</div>'+week(2)+
        panel('NEXT APPOINTMENT','Wed, 9 April','09:30 am · General clinic',Clock3)+
        '<h3>Visit details</h3>'+detail('Location','Main reception')+'<div class="action">Change appointment</div>',0],
      ['Appointment changes','Visit updated',
        '<div class="confirmation">'+icon(Check,34)+'<b>New time confirmed</b></div>'+
        '<div class="date-card"><small>THURSDAY</small><h2>10 April</h2><b>11:00 – 11:30 am</b></div>'+
        detail('Service','General clinic')+detail('Check in at','Main reception')+detail('Previous visit','9 Apr · 09:30')+'<div class="action">View appointment</div>',1],
    ],
  },
  {
    id:'learning-platform', colors:['#b7a3cd','#e9e0ea','#563657','#f0e7f2'], nav:[[BookOpen,'Courses'],[ListChecks,'Activities'],[Award,'Progress']],
    screens:[
      ['Learner workspace','My learning',
        `<div class="course-photo" style="background-image:linear-gradient(transparent 5%,#22142bd9),url(data:image/webp;base64,${coursePhoto})"><small>IN PROGRESS</small><h2>Digital skills<br>at work</h2></div>`+
        '<h3>Course progress</h3><div class="progress"><i></i></div><small>3 of 4 lessons complete</small>'+
        row(Play,'Organise a shared file','Lesson 4 · 8 minutes')+'<div class="action">Resume lesson</div>',0],
      ['Digital skills at work','Final activity',
        panel('LESSON 04','Share a file','Submit your practice exercise',BookOpen)+
        '<h3>Your submission</h3>'+row(FileText,'Team folder plan','Document attached')+
        detail('Submitted','Today · 09:38')+detail('Review status','With trainer')+
        '<div class="action">Review submission</div>',1],
    ],
  },
  {
    id:'field-services', colors:['#b49b76','#ecdbbd','#4f4935','#f1ead4'], nav:[[ClipboardCheck,'Jobs'],[Navigation,'Route'],[CircleUserRound,'Profile']],
    screens:[
      ['Technician workspace','Today’s jobs',
        '<div class="map"><div class="road a"></div><div class="road b"></div><div class="road c"></div><div class="route"></div><i>'+icon(MapPin,26)+'</i><span>Yaba</span></div>'+
        '<h3>Assigned visits</h3>'+row(Wrench,'Pump repair','09:30 · Yaba','01')+row(Flag,'Site inspection','13:00 · Surulere','02')+
        '<div class="action">Open first job</div>',0],
      ['Job sheet · FS-204','Service report',
        panel('SITE VISIT','Pump repair','Yaba · Work completed',Wrench)+
        '<h3>Visit record</h3>'+detail('Work done','Seal replaced')+detail('Parts used','Seal kit × 1')+detail('Site sign-off','Recorded')+
        '<div class="action">Send for review</div>',0],
    ],
  },
  {
    id:'associations', colors:['#92afb0','#dce8da','#164b4a','#dfede8'], nav:[[CreditCard,'Pass'],[CalendarDays,'Events'],[CircleUserRound,'Account']],
    screens:[
      ['Member portal','My membership',
        '<div class="pass"><small>ANNUAL MEMBERSHIP</small><div class="pass-symbol">'+icon(Users,32)+'</div><h2>Ada O.</h2><p>Member 0048</p><div class="tear"></div><b>Valid through 31 December</b></div>'+
        '<h3>Member services</h3>'+row(CreditCard,'Renew membership','Annual dues')+row(Ticket,'Annual meeting','Member registration'),0],
      ['Member 0048','Renewal receipt',
        '<div class="confirmation">'+icon(CheckCheck,32)+'<b>Payment confirmed</b></div>'+
        '<div class="receipt"><small>ANNUAL DUES</small><h2>₦15,000</h2><p>Membership renewal</p></div>'+
        detail('Reference','MEM-0048-R2')+detail('New expiry','31 Dec 2027')+detail('Status','Active')+
        '<div class="action">View member pass</div>',2],
    ],
  },
];

function phone([section,title,content,active],nav,index) {
  return `<div class="phone phone-${index}"><div class="screen"><header><b>9:41</b><i></i><span>${icon(Signal,13)}${icon(Wifi,13)}${icon(BatteryFull,16)}</span></header>
    <main><div class="context">${index ? icon(ArrowLeft,17) : icon(Grid2X2,15)} ${section}</div>
    <h1>${title}</h1>${content}</main>
    <footer>${nav.map(([shape,label],i)=>`<div class="${i===active?'current':''}">${icon(shape,17)}${label}</div>`).join('')}</footer>
    <div class="homebar"></div></div></div>`;
}
const css = `
  @font-face{font-family:Manrope;src:url(data:font/woff2;base64,${font});font-weight:200 800}
  *{box-sizing:border-box}body{margin:0;color:#203432;font:15px Manrope,sans-serif}
  .stage{width:1080px;height:720px;display:flex;align-items:center;justify-content:center;gap:35px;isolation:isolate;position:relative;overflow:hidden;background:linear-gradient(125deg,var(--pale),var(--back))}
  .stage:before{content:"";position:absolute;inset:-60%;z-index:-1;transform:rotate(-28deg);background:linear-gradient(90deg,transparent 25%,#fff4 25.3%,transparent 38%,#fff5 39%,transparent 40%,transparent 59%,#0001 59.3%,transparent 78%)}
  .phone{position:relative;width:294px;height:601px;padding:7px;border:2px solid #9c9c94;border-radius:43px;background:#252723;box-shadow:inset 0 0 0 2px #474b49,3px 3px 0 #50544f,14px 23px 22px -12px #2430216b,24px 42px 46px -18px #24302155}
  .phone-0{transform:translateY(-15px) rotate(-3deg)}.phone-1{transform:translateY(16px) rotate(2deg)}
  .screen{position:relative;height:100%;border-radius:33px;background:#fcfcf9;overflow:hidden;display:flex;flex-direction:column}
  header{height:37px;flex:none;display:flex;align-items:center;justify-content:space-between;padding:3px 20px 0;color:#202322;font-size:11px}header i{border-radius:12px;width:62px;height:16px;background:#171918;position:absolute;left:50%;transform:translateX(-50%)}
  header span{display:flex;align-items:center;gap:2px}main{flex:1;padding:13px 17px;min-height:0}
  .context{display:flex;align-items:center;gap:7px;color:var(--ink);font-size:12px;font-weight:700}
  h1,h2,h3,p{margin:0}h1{font-size:29px;line-height:1.14;letter-spacing:-1.5px;margin:9px 0 17px}h2{font-size:25px;line-height:1.08;letter-spacing:-1.1px}
  h3{font-size:16px;letter-spacing:-.4px;margin:20px 0 6px}small{display:block;font-size:11px;color:#52605e}p{font-size:13px}
  .panel,.pass,.course-photo{position:relative;isolation:isolate;overflow:hidden;border-radius:15px;background:var(--ink);color:white;padding:18px 15px}
  .panel{min-height:119px}.panel small,.pass small,.course-photo small,.receipt small,.score small,.date-card small,.dateline{font-size:10px;font-weight:800;letter-spacing:1.1px}
  .panel small,.pass small,.course-photo small{color:#ffffffe0}.panel h2,.pass h2{margin:12px 0 6px}.panel i{position:absolute;right:-11px;bottom:-8px;z-index:-1;color:#ffffff36;transform:rotate(-16deg)}
  .row{display:flex;align-items:center;gap:10px;padding:11px 0;border-bottom:1px solid #dbe1db}.row i,.student span{background:var(--tint);color:var(--ink);display:grid;place-items:center;width:32px;height:32px;border-radius:9px;flex:none}
  .row b,.student b{font-size:13px}.row small{margin-top:2px}.row strong{margin-left:auto;color:var(--ink);font-size:13px}
  .line{display:flex;justify-content:space-between;align-items:center;gap:6px;padding:11px 0;border-bottom:1px solid #dbe1db;font-size:12px}.line b{font-size:13px}
  .action{margin-top:15px;background:var(--ink);color:#fff;font-weight:750;border-radius:10px;text-align:center;padding:11px;font-size:13px}
  footer{display:flex;justify-content:space-around;align-items:center;height:47px;border-top:1px solid #e1e5df;background:white;color:#687672}
  footer div{display:grid;justify-items:center;gap:2px;font-size:9px;font-weight:700}footer .current{color:var(--ink)}footer .current svg{fill:var(--tint)}
  .homebar{height:4px;width:80px;margin:7px auto;border-radius:4px;background:#26312d}
  .student{display:flex;align-items:center;gap:9px;margin:0 0 13px}.student span{border-radius:50%;font-size:12px;font-weight:800}
  .score,.date-card,.receipt{background:var(--tint);padding:17px 15px;border-radius:12px;color:var(--ink)}.score h2,.receipt h2{font-size:44px;margin:5px 0}.score h2 span{font-size:22px}.date-card h2{font-size:34px;margin:6px 0}.date-card b{font-size:13px}
  .week{display:flex;justify-content:space-between;margin:7px 0 13px}.week div{width:34px;display:grid;place-items:center;padding:5px;border-radius:9px}.chosen,.confirmation{background:var(--tint);color:var(--ink)}
  .confirmation{display:flex;align-items:center;gap:10px;font-size:14px;padding:12px;margin-bottom:12px;border-radius:12px}
  .course-photo{height:144px;background-size:cover;background-position:center;display:flex;flex-direction:column;justify-content:flex-end;gap:6px}
  .progress{height:7px;border-radius:6px;background:var(--tint);margin:10px 0 6px}.progress i{display:block;width:75%;height:100%;background:var(--ink);border-radius:inherit}
  .map{height:124px;border-radius:12px;background:repeating-linear-gradient(0deg,#d8dfc7 0 24px,#f5f2dc 24px 29px);overflow:hidden;position:relative}
  .road{position:absolute;width:24px;height:230px;background:#ffffed;top:-35px;transform:rotate(32deg)}.road.a{left:24px}.road.b{left:110px}.road.c{right:8px}
  .route{position:absolute;top:46px;left:48px;width:106px;height:37px;border-left:5px solid #a36424;border-top:5px solid #a36424;transform:skew(-28deg);border-radius:6px}.map i{position:absolute;left:148px;top:23px;color:#734515}.map span{position:absolute;bottom:10px;right:12px;font-size:12px;font-weight:800}
  .pass{background:repeating-radial-gradient(ellipse at right top,#154846 0 18px,#295b54 19px 20px)}.pass-symbol{margin-top:13px;color:#d4eaa1}.pass h2{font:31px Georgia,serif;margin:5px 0}.tear{border-top:1px dashed #b9d6ac;margin:15px 0 9px}.pass b{font-size:11px}
`;
const browser = await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL || (process.platform === 'win32' ? 'msedge' : undefined)});
try {
  const page = await browser.newPage({viewport:{width:1080,height:720},deviceScaleFactor:1.5});
  for (const app of mockups) {
    const [back,pale,ink,tint] = app.colors;
    await page.setContent(`<style>${css}</style><div class="stage" style="--back:${back};--pale:${pale};--ink:${ink};--tint:${tint}">${app.screens.map((screen,i)=>phone(screen,app.nav,i)).join('')}</div>`);
    await page.evaluate(async () => {
      await document.fonts.ready;
      for(const main of document.querySelectorAll('main')) {
        if (main.scrollHeight > main.clientHeight) throw new Error('Screen content exceeds the phone: ' + main.querySelector('h1').textContent);
      }
    });
    await sharp(await page.screenshot()).webp({quality:90}).toFile(`src/assets/images/apps/${app.id}.webp`);
    console.log('Rendered '+app.id);
  }
} finally { await browser.close(); }
