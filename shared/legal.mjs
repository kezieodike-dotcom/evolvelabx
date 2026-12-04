import { projectContact } from './project-plans.mjs';

export const policyVersion = '2026-12-04';
export const operator = 'Evolve Limited';
export const businessAddress = '75 Sijuola Street, Okota, Lagos, Nigeria';
export const privacyPhone = '+2348169400427';
export const privacyEmail = projectContact.email;
export const privacyMailto = `mailto:${privacyEmail}?subject=Evolvelabx%20privacy%20request`;
export const complaintUrl = 'https://services.ndpc.gov.ng/breach/';

export const legalPages = {
  '/legal': {
    title: 'Legal & privacy', summary: 'Find the policies that apply when you visit Evolvelabx, send an enquiry or use a client workspace.',
    sections: [],
  },
  '/privacy': {
    title: 'Privacy policy', summary: 'This policy explains how Evolvelabx handles personal information through its website, enquiries and client portal.',
    sections: [
      ['Who handles your information', 'Evolve Limited operates Evolvelabx and is the data controller for information you provide directly through this website. For information a client organization provides in its workspace, contact its administrator or write to us so we can direct your request to the right person.'],
      ['Enquiries and quotes', 'When you contact us, we use your name, email and message to reply. Depending on the form, we also receive your organization, country, service interest, project brief, budget, referral or campaign source, and preferred meeting time. We record your acknowledgement and a reference for follow-up. We use your consent to respond to general enquiries and take steps at your request when preparing a quote or proposed engagement.'],
      ['Client workspaces', 'Workspace accounts connect your email and sign-in details to an organization and role. Project updates, support tickets, files, feature requests and activity records help deliver the services agreed with the client. We process this information to perform our engagements and for our legitimate interest in securing accounts, investigating problems and maintaining the service. We also handle records and rights requests where required by law.'],
      ['Analytics and external services', 'With your permission, we record individual events such as a page view, the page path, campaign label and time, and use them to produce reports. The analytics event excludes the text of your enquiry. Choosing a WhatsApp link opens a conversation with a suggested message. You decide whether to send it. WhatsApp processes your use of its service under its own privacy policy.'],
      ['Who receives information', 'Authorized Evolvelabx staff handle requests. Depending on the service in use, hosting, email delivery, sign-in and customer relationship management providers may process information for the relevant task. Google sign-in is optional where offered. Recipients may process information outside Nigeria. You can ask which recipients and safeguards apply to your information.'],
      ['How long records are kept', 'Retention depends on the record. For enquiries, we consider the time needed to answer and follow up. For client work, we consider the engagement, support needs, disputes and applicable record-keeping obligations. Contact us for the retention period that applies to your record or to request deletion. Browser storage lifetimes are explained in the cookie notice.'],
      ['Your choices and rights', 'You may ask for access, a copy, correction, deletion, restriction or portability of your information, or object to processing where applicable. You can withdraw consent for future processing and change your analytics choice in Cookie settings. Identify the account or enquiry concerned and the action you want. We may need to verify your identity before disclosing information or making changes. Please leave passwords and identity documents out of your initial message.'],
      ['Complaints', 'You may complain directly to the Nigeria Data Protection Commission about the handling of your personal information. You can also contact Evolvelabx to seek a resolution.'],
    ],
  },
  '/terms': {
    title: 'Terms of use', summary: 'Evolve Limited operates the Evolvelabx website, public resources and client portal. These terms explain how to use them and how project engagements are agreed.',
    sections: [
      ['Enquiries and engagements', 'An enquiry starts a discussion. Project scope, price, taxes where applicable, delivery dates, payment terms, ownership, cancellation and support are set out in the written quote or engagement you accept. A preferred meeting time is a request until confirmed.'],
      ['The Christmas project offer', 'The advertised 50% project offer runs from 4 through 28 December 2026, Lagos time. Use the Christmas offer page to request a quote for your project. Check the scope, price before the discount, amount saved and final price in your written quote before deciding to proceed.'],
      ['Accounts and workspaces', 'Use the account and workspace your organization authorizes you to access. Keep sign-in details private and contact us if your access should change. Share files and information only when you have the necessary permission.'],
      ['Resources and third-party sites', 'Site materials and demonstrations help you evaluate possible services. Rights to project deliverables are governed by your engagement. External sites, messaging services and sign-in providers have their own terms and privacy practices.'],
      ['Questions and consumer rights', 'Contact Evolvelabx with the project or enquiry reference if you have a question about these terms, a quote or a charge. Applicable statutory consumer and privacy rights continue to apply.'],
    ],
  },
  '/cookies': {
    title: 'Cookies & browser storage', summary: 'Evolvelabx uses browser storage for account access, workspace features and your analytics choice.',
    sections: [
      ['Your analytics choice', 'We save your choice in local storage under evx-analytics. It stays in this browser until you change it or clear site data. Choose Accept analytics to allow optional measurement. Choose Decline to stop it. Changing your choice applies to future events.'],
      ['Portal sign-in', 'The evx_portal_session cookie authenticates requests to the client portal. It has a 12-hour maximum age and is cleared at sign-out. Where Google sign-in is enabled, evx_google_flow helps complete the sign-in securely. It lasts up to 10 minutes and is cleared when the flow completes. These cookies serve account access independently of analytics.'],
      ['Tab storage and drafts', 'The portal can remember the selected workspace and save an unfinished feature request in session storage. This can include its title, description, intended users and target date. A successful submission clears that draft. Session storage normally ends when the tab is closed. Use your browser’s site-data controls on a shared device.'],
      ['Managing storage', 'Use Cookie settings below to change optional analytics. Your browser can clear stored data or block cookies. Blocking portal cookies can prevent sign-in, and clearing storage can discard drafts and reset your analytics preference.'],
    ],
  },
  '/accessibility': {
    title: 'Accessibility', summary: 'We aim to make Evolvelabx usable with a keyboard, assistive technology and different screen sizes.',
    sections: [
      ['Using the website', 'Use Skip to content to move past the header, Tab to move between controls, and Escape to close the navigation drawer or a dialog. Turning on reduced motion in your device settings shows still backgrounds in place of decorative videos and stops automatic movement in the project carousel.'],
      ['Reporting a barrier', 'If a page or form prevents you from completing a task, send the page address, the task you were trying to complete and your preferred way to receive a reply. Your browser or assistive technology can help us reproduce the issue. You can request an alternative way to access the information.'],
      ['Accessibility standard', 'WCAG 2.2 Level AA guides our work. This statement describes our accessibility goals and available features.'],
    ],
  },
};
