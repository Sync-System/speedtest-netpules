import { SITE } from "./site";

export interface Page {
  /** URL path without the leading slash. Served as <slug>.html. */
  slug: string;
  /** Short label for navigation links. */
  nav: string;
  title: string;
  description: string;
  /** ISO date. Update it when the text changes: it feeds the sitemap. */
  updated: string;
  kind: "guide" | "info";
  /** Trusted HTML written in this file, never user input. */
  body: string;
}

const UPDATED = "2026-12-27";
const contactLine = SITE.contactEmail
  ? `<p>Questions? Write to <a href="mailto:${SITE.contactEmail}">${SITE.contactEmail}</a>.</p>`
  : "";

const guides: Page[] = [
  {
    slug: "what-is-a-good-internet-speed",
    nav: "What is a good internet speed?",
    title: "What is a good internet speed?",
    description:
      "How many Mbps you need for streaming, video calls, gaming and working from home, and how to work out the right speed for your household.",
    updated: UPDATED,
    kind: "guide",
    body: `
<p class="lead">For one or two people, 50 Mbps download and 10 Mbps upload is comfortable. A busy family home is better with 100 to 300 Mbps. Beyond that, most people won't notice the difference day to day.</p>
<h2>What each activity needs</h2>
<p>These are approximate figures for one device. Services change their requirements, so treat them as a guide.</p>
<div class="table-scroll"><table>
<thead><tr><th>Activity</th><th>Download</th><th>Upload</th></tr></thead>
<tbody>
<tr><td>Web and email</td><td>1–5 Mbps</td><td>1 Mbps</td></tr>
<tr><td>Music streaming</td><td>1 Mbps</td><td>–</td></tr>
<tr><td>HD video (1080p)</td><td>5 Mbps</td><td>–</td></tr>
<tr><td>4K video</td><td>15–25 Mbps</td><td>–</td></tr>
<tr><td>HD video call</td><td>3–4 Mbps</td><td>3–4 Mbps</td></tr>
<tr><td>Online gaming</td><td>3–6 Mbps</td><td>1 Mbps</td></tr>
<tr><td>Cloud backup</td><td>–</td><td>10+ Mbps</td></tr>
</tbody></table></div>
<h2>Work out what your home needs</h2>
<ol>
<li>List what happens <strong>at the same time</strong> on a busy evening, not everything you own.</li>
<li>Add up the download figures. Two 4K streams and one video call come to about 54 Mbps.</li>
<li>Add about a third for phones, updates and backups running quietly. That makes roughly 70 Mbps.</li>
</ol>
<p>Do the same for upload if anyone works from home. Two HD calls at once need around 8 Mbps of upload, which some cable and DSL plans barely provide.</p>
<h2>Speed isn't the only number</h2>
<p>Video streams store a few seconds in advance, so they only need enough Mbps. Calls and games can't do that. For those, look at three other results:</p>
<ul>
<li><strong>Ping</strong> under about 60 ms feels responsive. Over 150 ms, games and conversations feel delayed.</li>
<li><strong>Jitter</strong> under about 20 ms keeps calls smooth.</li>
<li><strong>Ping under load</strong> should stay close to your normal ping. A big jump is called <a href="/what-is-bufferbloat">bufferbloat</a>.</li>
</ul>
<p>If your speed is fine but calls still freeze, a faster plan probably won't help. Start with <a href="/how-to-fix-high-ping">how to fix high ping</a>.</p>
<h2>Is your result lower than your plan?</h2>
<p>Plans are usually sold as "up to" a speed, and a small shortfall is normal. Test with a cable plugged into the router before you complain to your provider, because Wi-Fi is often the reason. See <a href="/why-is-my-wifi-slow">why is my Wi-Fi slow?</a></p>`,
  },
  {
    slug: "why-is-my-wifi-slow",
    nav: "Why is my Wi-Fi slow?",
    title: "Why is my Wi-Fi slow? Find the cause in 10 minutes",
    description:
      "A simple test that shows whether your Wi-Fi, your router or your provider is the problem, and the fixes that work for each one.",
    updated: UPDATED,
    kind: "guide",
    body: `
<p class="lead">Before you change anything, find out which part is slow. Run one test near the router on Wi-Fi and one with a network cable. The difference tells you where to look.</p>
<h2>Find the slow part</h2>
<ol>
<li>Pause downloads, streaming and backups on every device.</li>
<li>Stand in the same room as the router and <a href="/">run a speed test</a> on Wi-Fi.</li>
<li>Connect a computer to the router with a network cable, turn its Wi-Fi off, and test again.</li>
<li>Test once more on Wi-Fi in the room where it feels slow.</li>
</ol>
<div class="table-scroll"><table>
<thead><tr><th>What you see</th><th>Likely cause</th></tr></thead>
<tbody>
<tr><td>Cable is slow too</td><td>Your provider, modem or plan</td></tr>
<tr><td>Cable is fast, Wi-Fi is slow everywhere</td><td>Router, its settings, or interference</td></tr>
<tr><td>Fast near the router, slow far away</td><td>Distance and walls</td></tr>
<tr><td>Slow only on one device</td><td>That device</td></tr>
<tr><td>Slow only in the evening</td><td>Congestion, yours or your provider's</td></tr>
</tbody></table></div>
<h2>If the problem is distance</h2>
<ul>
<li>Move the router to the middle of your home, high up and in the open. Not in a cupboard, behind a TV or on the floor.</li>
<li>Thick walls, metal, mirrors and water tanks block the signal. Even one brick wall makes a clear difference.</li>
<li>For a large home, a mesh system or a second access point connected by cable works better than a cheap repeater, which often halves the speed.</li>
</ul>
<h2>If Wi-Fi is slow even close to the router</h2>
<ul>
<li><strong>Use the 5 GHz or 6 GHz band.</strong> The 2.4 GHz band reaches further but is much slower and shared with neighbours, Bluetooth and microwave ovens.</li>
<li><strong>Change the channel.</strong> In a block of flats, many routers share the same one. Set it to automatic, or on 2.4 GHz try 1, 6 or 11.</li>
<li><strong>Restart and update the router.</strong> A restart clears temporary faults, and updates fix bugs.</li>
<li><strong>Check its age.</strong> A router from before about 2014 may not support modern Wi-Fi speeds at all.</li>
</ul>
<h2>If only one device is slow</h2>
<p>Update its system, turn off any VPN and test again. Close browser tabs and apps that use the network. Older phones and laptops have slower Wi-Fi hardware that no router can speed up.</p>
<h2>If the cable test is slow too</h2>
<p>Wi-Fi isn't your problem. Restart the modem, try another cable, and test at different times of day. Write down three or four results with their times. If they stay well below your plan, send them to your provider. That record makes the conversation much shorter.</p>`,
  },
  {
    slug: "how-to-fix-high-ping",
    nav: "How to fix high ping",
    title: "How to fix high ping and lag",
    description:
      "What counts as high ping, why more Mbps rarely helps, and the steps that do lower lag in games and video calls.",
    updated: UPDATED,
    kind: "guide",
    body: `
<p class="lead">Ping is delay, not speed. A faster plan rarely fixes it. The usual causes are Wi-Fi, a busy connection, or a server that is simply far away.</p>
<h2>What counts as high</h2>
<div class="table-scroll"><table>
<thead><tr><th>Ping</th><th>How it feels</th></tr></thead>
<tbody>
<tr><td>Under 30 ms</td><td>Excellent, even for competitive games</td></tr>
<tr><td>30–60 ms</td><td>Good for almost everything</td></tr>
<tr><td>60–150 ms</td><td>Noticeable in fast games, fine for calls</td></tr>
<tr><td>Over 150 ms</td><td>People talk over each other, games lag</td></tr>
</tbody></table></div>
<h2>Fix it, in this order</h2>
<ol>
<li><strong>Plug in a cable.</strong> Wi-Fi adds delay and, worse, makes it uneven. This one step fixes many lag problems.</li>
<li><strong>Stop background traffic.</strong> Cloud backups, game updates and someone else's streaming all fill the line. Test again with them paused.</li>
<li><strong>Compare your ping with your ping under load.</strong> If it jumps while the line is busy, you have <a href="/what-is-bufferbloat">bufferbloat</a>, which a router setting can often fix.</li>
<li><strong>Choose a closer server.</strong> Many games let you pick a region. Pick the nearest one.</li>
<li><strong>Turn off your VPN.</strong> It sends your traffic on a detour. Occasionally a VPN finds a better route, but usually it adds delay.</li>
<li><strong>Restart the router and modem</strong> if the ping was fine last week and isn't now.</li>
</ol>
<h2>What you can't fix</h2>
<p>Signals in fibre travel at about 200,000 km per second, so distance sets a minimum. A server 5,000 km away can't answer in much less than 50 ms, and real routes are longer than a straight line. Older satellite internet, using satellites about 36,000 km up, has a ping of around 600 ms whatever you do. Newer low-orbit services are far quicker.</p>
<h2>High ping only in our test?</h2>
<p>Our ping is the time to reach <em>our</em> server. If that server is far from you, the number is higher than you'd see with a nearby game server. The result page tells you when this is likely.</p>
<h2>When to call your provider</h2>
<p>If the ping is high with a cable, with nothing else running, at several times of day, the problem is probably outside your home. Give your provider your results and the times you measured them.</p>`,
  },
  {
    slug: "what-is-bufferbloat",
    nav: "What is bufferbloat?",
    title: "What is bufferbloat, and how do you fix it?",
    description:
      "Why your calls freeze when someone starts a download, how to test for bufferbloat, and the router setting that fixes it.",
    updated: UPDATED,
    kind: "guide",
    body: `
<p class="lead">Bufferbloat is delay caused by a queue. When your connection is full, your router or modem stores waiting data instead of dropping it. Everything behind that queue, including your video call, has to wait.</p>
<h2>A simple picture</h2>
<p>Imagine one supermarket checkout. A large download arrives with 50 full trolleys, then your video call arrives with a single item. With one long queue, the single item waits behind all 50. A smart router opens an express lane, so small, urgent items pass quickly.</p>
<h2>How to test for it</h2>
<p><a href="/">Run a speed test</a> and compare <strong>Ping</strong> with <strong>Ping under load</strong>. We measure the second one while your download is running at full speed.</p>
<div class="table-scroll"><table>
<thead><tr><th>Increase under load</th><th>What it means</th></tr></thead>
<tbody>
<tr><td>Under 30 ms</td><td>Good, you won't notice it</td></tr>
<tr><td>30–100 ms</td><td>Mild, fast games may suffer</td></tr>
<tr><td>100–300 ms</td><td>Calls stutter while others download</td></tr>
<tr><td>Over 300 ms</td><td>Severe, the connection feels broken when busy</td></tr>
</tbody></table></div>
<p>If the test shows "Severe", our server got no reply at all while your line was full.</p>
<h2>How to fix it</h2>
<ol>
<li><strong>Look for "SQM", "Smart Queue Management" or "QoS"</strong> in your router's settings. The best options are called <em>CAKE</em> or <em>FQ-CoDel</em>.</li>
<li><strong>Set its speed limits to about 85–95% of your measured speeds.</strong> This keeps the queue inside your router, where it can be managed, rather than in your provider's equipment.</li>
<li><strong>Test again.</strong> Your top speed will be slightly lower and your ping under load should be much lower. If it isn't, reduce the limits a little more.</li>
</ol>
<p>If your router has no such setting, you can limit the speed of the apps that fill the line, such as cloud backup or game downloads, or replace the router with one that supports SQM.</p>
<h2>Will a faster plan help?</h2>
<p>Only partly. A faster line fills up less often, but when it does fill, the queue is still there. Managing the queue fixes the cause.</p>`,
  },
  {
    slug: "mbps-vs-mbs",
    nav: "Mbps vs MB/s",
    title: "Mbps vs MB/s: why downloads look slower than your plan",
    description:
      "The difference between megabits and megabytes, how to convert them, and how long common downloads take at each speed.",
    updated: UPDATED,
    kind: "guide",
    body: `
<p class="lead">Internet plans are sold in megabits per second (Mbps). Download windows usually show megabytes per second (MB/s). One byte is 8 bits, so divide Mbps by 8. A 100 Mbps plan downloads at up to 12.5 MB/s.</p>
<h2>Quick conversion</h2>
<div class="table-scroll"><table>
<thead><tr><th>Plan</th><th>Download window</th><th>1 GB file</th><th>50 GB game</th></tr></thead>
<tbody>
<tr><td>10 Mbps</td><td>1.25 MB/s</td><td>13 min</td><td>11 hours</td></tr>
<tr><td>25 Mbps</td><td>3.1 MB/s</td><td>5 min</td><td>4.4 hours</td></tr>
<tr><td>50 Mbps</td><td>6.25 MB/s</td><td>2.7 min</td><td>2.2 hours</td></tr>
<tr><td>100 Mbps</td><td>12.5 MB/s</td><td>80 sec</td><td>67 min</td></tr>
<tr><td>500 Mbps</td><td>62.5 MB/s</td><td>16 sec</td><td>13 min</td></tr>
<tr><td>1,000 Mbps</td><td>125 MB/s</td><td>8 sec</td><td>7 min</td></tr>
</tbody></table></div>
<p>These are best-case times. Expect real downloads to take a little longer.</p>
<h2>How to tell them apart</h2>
<p>Look at the letter b. A small <strong>b</strong> means bits, as in Mb or Mbps. A capital <strong>B</strong> means bytes, as in MB or MB/s. Network speeds are measured in bits, file sizes in bytes.</p>
<h2>Still slower after converting?</h2>
<ul>
<li><strong>The other server may be the limit.</strong> A website can only send as fast as it allows. Try a second download from somewhere else.</li>
<li><strong>Your line is shared.</strong> Someone streaming in the next room uses part of it.</li>
<li><strong>Wi-Fi may be the limit.</strong> Test with a cable to find out. <a href="/why-is-my-wifi-slow">Here's how.</a></li>
<li><strong>Your disk or computer may be busy.</strong> Large games are unpacked while they download, which can be slower than the network.</li>
</ul>`,
  },
];

const info: Page[] = [
  {
    slug: "about",
    nav: "About",
    title: "About Speedtest4u",
    description: "What Speedtest4u is, how it differs from other speed tests, and what it doesn't do.",
    updated: UPDATED,
    kind: "info",
    body: `
<p class="lead">Speedtest4u is a free internet speed test that runs in your browser. There is no app, no account and no payment.</p>
<h2>What we try to do differently</h2>
<ul>
<li><strong>Show the whole picture.</strong> Alongside download and upload, we measure ping, jitter and how your connection behaves when it's busy. That last one explains many problems that a speed number can't.</li>
<li><strong>Say what the numbers mean.</strong> After each test you see what your connection can handle, in plain words.</li>
<li><strong>Be honest about limits.</strong> We show the range we measured as well as one figure, and tell you when our server is probably too far away for a fair result.</li>
<li><strong>Keep your results private.</strong> They stay in your browser. See the <a href="/privacy">privacy policy</a>.</li>
</ul>
<h2>What it isn't</h2>
<p>A single test is a snapshot, not a certified measurement of your plan. Run several, at different times, before drawing conclusions. If you want the detail, read <a href="/how-it-works">how the test works</a>.</p>
${contactLine}`,
  },
  {
    slug: "how-it-works",
    nav: "How the test works",
    title: "How our speed test works",
    description:
      "Exactly how Speedtest4u measures download, upload, ping, jitter and ping under load, and what can make a result wrong.",
    updated: UPDATED,
    kind: "info",
    body: `
<p class="lead">The test takes about 20 seconds and moves real data between your browser and our server. This page explains each step, so you can judge the result for yourself.</p>
<h2>1. Ping and jitter</h2>
<p>Your browser sends 10 tiny requests, one after another. We ignore the first, because it includes the time to set up the connection. <strong>Ping</strong> is the middle value of the rest, so one slow reply can't distort it. <strong>Jitter</strong> is the average difference between one reply and the next.</p>
<h2>2. Download</h2>
<p>Your browser downloads random data over several streams at once for 8 seconds. Random data can't be compressed, so nothing along the way can make the speed look higher than it is. The first 1.8 seconds don't count, because connections start slowly and speed up. The result is the average of the remaining 6.2 seconds.</p>
<h2>3. Ping under load</h2>
<p>While the download is running, we measure the ping again, up to three times. The difference from your normal ping shows <a href="/what-is-bufferbloat">bufferbloat</a>.</p>
<h2>4. Upload</h2>
<p>The same method in the other direction. We compare what your browser sent with what our server says it received, and count the lower figure.</p>
<h2>How much data it uses</h2>
<p>It depends on your speed, because the test runs for a fixed time. At 20 Mbps it uses about 20 MB in each direction. At 100 Mbps it's about 100 MB in each direction. Keep that in mind on a limited mobile plan.</p>
<h2>What can make a result wrong</h2>
<ul>
<li><strong>Distance.</strong> A far-away server lowers the measured speed. We warn you when the ping suggests this.</li>
<li><strong>Wi-Fi.</strong> You are testing your Wi-Fi as well as your internet connection.</li>
<li><strong>Other traffic.</strong> Anything else using the line takes its share.</li>
<li><strong>Your device.</strong> On very fast connections, an older phone or computer may be the limit.</li>
<li><strong>VPNs.</strong> You are testing the route through the VPN.</li>
</ul>
<h2>Why two speed tests disagree</h2>
<p>They use different servers, different routes and different methods. Comparing results from the same test over time tells you more than comparing two different tests once.</p>`,
  },
  {
    slug: "privacy",
    nav: "Privacy policy",
    title: "Privacy policy",
    description: "What data Speedtest4u uses, what stays in your browser, and which other services are involved.",
    updated: UPDATED,
    kind: "info",
    body: `
<p class="lead">You don't need an account, your test results stay in your browser, and we don't use tracking or advertising cookies.</p>
<h2>What we process</h2>
<p>When you open this site or run a test, our server receives your IP address. That is how the internet works: we need it to send data back to you. We also use it to show your approximate location and internet provider, and to limit misuse. It may be kept in memory for a short time, so that the same lookup isn't repeated.</p>
<h2>Other services involved</h2>
<ul>
<li><strong>Location and provider lookup.</strong> Depending on which of our servers you reach, your IP address may be sent to ipapi.co or, if that fails, ipwho.is.</li>
<li><strong>IPv4 detection.</strong> Your browser contacts ipify.org directly to find your IPv4 address, so that service sees your IP address.</li>
<li><strong>Packet loss.</strong> When this measurement is available, your browser sends small test packets through a Cloudflare relay, which sees your IP address.</li>
<li><strong>Hosting.</strong> The companies that host this site and its test servers process your IP address to deliver it and may keep technical logs.</li>
</ul>
<p>These services handle data under their own privacy policies.</p>
<h2>What stays on your device</h2>
<p>Your last 3 results and your light or dark mode choice are saved in your browser's local storage. We don't receive them. Clear this site's data in your browser settings to delete them.</p>
<h2>What we don't do</h2>
<ul>
<li>We don't keep a database of test results.</li>
<li>We don't sell your data.</li>
<li>We don't set tracking or advertising cookies.</li>
<li>We don't load fonts from outside services.</li>
</ul>
<h2>Your rights</h2>
<p>Depending on where you live, you may have the right to ask what data is held about you, or to have it corrected or deleted.${SITE.contactEmail ? "" : " As we don't keep accounts or test results, there is normally nothing stored that we could link to you."}</p>
${contactLine}
<h2>Changes</h2>
<p>If this policy changes, we'll update this page and the date at the top.</p>`,
  },
  {
    slug: "terms",
    nav: "Terms of use",
    title: "Terms of use",
    description: "The terms for using Speedtest4u: free to use, no guarantees, and fair use of the test servers.",
    updated: UPDATED,
    kind: "info",
    body: `
<p class="lead">By using Speedtest4u you agree to these terms. If you don't agree, please don't use the site.</p>
<h2>Using the test</h2>
<p>You may use the speed test free of charge, for personal or business purposes. A test transfers a lot of data. Your provider may charge you for it, and you are responsible for those charges.</p>
<h2>Fair use</h2>
<p>Please don't:</p>
<ul>
<li>run automated or continuous tests against our servers,</li>
<li>try to overload, disrupt or break into the service,</li>
<li>use our test servers for anything other than testing your connection through this site.</li>
</ul>
<p>We limit the number of requests and may block misuse.</p>
<h2>No guarantee</h2>
<p>Results are estimates and depend on many things outside our control. They are not a certified measurement and may not be accepted as evidence in a dispute with your provider. The site is provided "as is". We don't promise that it will always be available or free of errors.</p>
<h2>Liability</h2>
<p>As far as the law allows, we are not liable for losses that result from using the site or relying on its results. Nothing in these terms limits rights that the law doesn't allow us to limit.</p>
<h2>Changes</h2>
<p>We may update these terms. The date at the top shows the latest version.</p>
${contactLine}`,
  },
];

if (SITE.contactEmail) {
  info.push({
    slug: "contact",
    nav: "Contact",
    title: "Contact us",
    description: "How to reach Speedtest4u with questions, corrections or problems.",
    updated: UPDATED,
    kind: "info",
    body: `
<p class="lead">Email <a href="mailto:${SITE.contactEmail}">${SITE.contactEmail}</a>.</p>
<h2>Reporting a wrong result?</h2>
<p>Please include your result (use "Copy result" after a test), your browser and device, whether you used Wi-Fi or a cable, and your country. You don't need to send your IP address.</p>
<h2>Slow internet?</h2>
<p>We can't change your connection, but these guides may help: <a href="/why-is-my-wifi-slow">why is my Wi-Fi slow?</a> and <a href="/how-to-fix-high-ping">how to fix high ping</a>. For a fault on the line, contact your internet provider.</p>`,
  });
}

const hub: Page = {
  slug: "guides",
  nav: "Guides",
  title: "Internet speed guides",
  description: "Short, practical guides to slow Wi-Fi, high ping, bufferbloat and choosing the right internet speed.",
  updated: UPDATED,
  kind: "info",
  body: `<ul class="hub">${guides
    .map((g) => `<li><h2><a href="/${g.slug}">${g.nav}</a></h2><p>${g.description}</p></li>`)
    .join("")}</ul>`,
};

export const GUIDES = guides;
export const INFO = info;
export const PAGES: Page[] = [hub, ...guides, ...info];
