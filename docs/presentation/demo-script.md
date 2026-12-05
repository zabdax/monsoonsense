# MONSOONSENSE: 3-minute booth demo script

Status: **draft v1, 5 Dec 2026** · Task P-7 · Bangla needs a native-speaker read (task P-5).
Format: a judge walks up to the booth. Judges set the time, so there are three lengths: **3:00 (this script)**, a **90-second cut** and a **Q&A sheet**.
Speakers: **A = science** (the team member who explains the method), **B = driver** (clicks the laptop). If one person does both, read both columns.
Every number below comes from `data/processed/backtest.json` at commit `2ef923f` or later. Re-check after any new backtest run.

## Before the judge arrives (2 minutes)

1. Laptop on power, Wi-Fi **off**, brightness full, notifications off, browser zoom 100%.
2. Serve the build: `npm run build`, then `node e2e/serve.mjs`, and open `http://127.0.0.1:4310/`.
3. Language: **English** for the first pass. The বাংলা button (top right) switches the whole app.
4. Open five tabs in this order: Overview, Onset Forecast, Decision Lab, Validation, Findings.
5. In Onset Forecast, pick the season you rehearsed (see "Rehearsal tasks"), so the demo never starts on a blank choice.

## The 3-minute script

Scoring in brackets: Innovation 25 · Technical 25 · Usefulness 20 · Demo 20 · Presentation 10.

| Time | Screen | Say (English) | বলুন (বাংলা) | Scoring |
|---|---|---|---|---|
| 0:00 to 0:25 | **Overview**, tower map. Point at Barishal. | "Aman rice farmers plant with the monsoon. An early shower looks like the start, but if the rain then stops, the seedlings die. Here, each tower is a rain site and each slice is one season since 1981. In Barishal, 84 percent of seasons had at least one false start. Across our four sites it is 72 percent." | "আমন ধানের চাষিরা বর্ষার ওপর ভরসা করে রোপণ করেন। প্রথম বৃষ্টিকে বর্ষার শুরু মনে হয়, কিন্তু তারপর বৃষ্টি থেমে গেলে চারা মরে যায়। এখানে প্রতিটি টাওয়ার একটি বৃষ্টি-কেন্দ্র, আর প্রতিটি স্তর ১৯৮১ সাল থেকে একটি মৌসুম। বরিশালে ৮৪ শতাংশ মৌসুমে অন্তত একবার ভুল শুরু হয়েছে। আমাদের চার কেন্দ্রে গড়ে ৭২ শতাংশ।" | Usefulness |
| 0:25 to 1:00 | Stay on Overview, then switch to **Onset Forecast**. | "Researchers Han and colleagues wrote a rule for when the monsoon has really started, but it only looks backward. We turn it into a forecast. Pick a day. The model sees rain only up to that day, then continues it with the ten most similar past years, and applies the same rule to each. The share that show a safe start is the probability." | "হান ও সহকর্মীরা বর্ষা সত্যিই শুরু হয়েছে কি না তার একটি নিয়ম লিখেছেন, কিন্তু সেটি শুধু পেছনে তাকায়। আমরা সেটিকে পূর্বাভাসে বদলেছি। একটি দিন বাছুন। মডেল শুধু সেই দিন পর্যন্ত বৃষ্টি দেখে, তারপর অতীতের সবচেয়ে মিল থাকা দশটি বছর দিয়ে তা এগিয়ে নেয়, এবং প্রতিটিতে একই নিয়ম খাটায়। যতগুলোতে নিরাপদ শুরু দেখা যায়, সেটাই সম্ভাবনা।" | Innovation, Technical |
| 1:00 to 1:35 | **Onset Forecast**: drag the **Issue date** slider once, then read the four boxes. | "Pick a past season and a day. The model sees rain only up to that day. These four boxes are its answer: the most likely onset window, the chance onset comes within 14 days, the chance the next wet spell is a false start, and, for checking, what really happened. On the chart, blue is our forecast, green is a perfect forecast, and grey dashed is plain climatology. The model never sees the season it is predicting." | "একটি অতীত মৌসুম আর একটি দিন বাছুন। মডেল শুধু সেই দিন পর্যন্ত বৃষ্টি দেখে। এই চারটি বক্স তার উত্তর: বর্ষা শুরুর সম্ভাব্য সময়, ১৪ দিনের মধ্যে শুরু হওয়ার সম্ভাবনা, পরের বৃষ্টি ভুল শুরু হওয়ার সম্ভাবনা, আর যাচাইয়ের জন্য আসলে কী ঘটেছিল। চার্টে নীল আমাদের পূর্বাভাস, সবুজ নিখুঁত পূর্বাভাস, আর ধূসর ড্যাশ সাধারণ জলবায়ু-গড়। মডেল যে মৌসুমের পূর্বাভাস দিচ্ছে, সেটি কখনও দেখে না।" | Demo, Technical |
| 1:35 to 2:05 | **Decision Lab** on Rajshahi: point at the loss chart, then scroll to the "Threshold rules versus the expected-loss rule" card. | "A farmer also needs to know if the field can hold water. This model tracks ponding, soaking and seedling age: two clocks, nursery and field. A fixed mid-June nursery is hard to beat. Our expected-loss rule compares sowing today with waiting, using every cost, and with no setting to tune it finds mid-June on its own. It matches or beats the fixed date at all four sites." | "চাষির আরও জানা দরকার জমিতে পানি ধরে থাকবে কি না। এই মডেল পানি জমা, মাটি ভেজা এবং চারার বয়স হিসাব করে: দুটি ঘড়ি, বীজতলা আর জমি। জুনের মাঝামাঝি নির্দিষ্ট বীজতলাকে হারানো কঠিন। আমাদের প্রত্যাশিত-ক্ষতি নিয়ম সব খরচ ধরে আজ বীজতলা করা আর অপেক্ষা করার তুলনা করে, এবং কিছু ঠিক না করে দিলেও নিজেই জুনের মাঝামাঝি তারিখ খুঁজে পায়। চারটি স্থানেই এটি নির্দিষ্ট তারিখের সমান বা ভালো।" | Technical, Innovation |
| 2:05 to 2:25 | **Validation**, RPSS panel (switch the score to RPSS if needed). | "We tested every season as if it were live, hiding the year being predicted. On the weekly-onset score, the forecast beats plain climatology by 7.4 percent, a small but real gain. A perfect forecast would reach about 55 percent. It does not predict the monsoon a month ahead." | "আমরা প্রতিটি মৌসুম এমনভাবে পরীক্ষা করেছি যেন সেটি এখনই ঘটছে, আর যে বছরের পূর্বাভাস সেটি লুকিয়ে রেখেছি। সাপ্তাহিক শুরুর স্কোরে পূর্বাভাস সাধারণ জলবায়ু-গড়ের চেয়ে ৭.৪ শতাংশ ভালো, ছোট কিন্তু বাস্তব উন্নতি। নিখুঁত পূর্বাভাস পেত প্রায় ৫৫ শতাংশ। এটি এক মাস আগে বর্ষা বলতে পারে না।" | Technical, Innovation |
| 2:25 to 2:45 | **Findings**. Point at the orange "73% → 18%" box. | "The most useful result is this one. A single go-or-wait message leaves 73 percent of 144 farmer types worse off. If each farmer compares the probability with their own risk limit, it falls to 18 percent. That is why we give a probability, not a yes or no." | "সবচেয়ে কাজের ফল এটি। একটি মাত্র 'রোপণ করুন বা অপেক্ষা করুন' বার্তা ১৪৪ ধরনের চাষির ৭৩ শতাংশকে ক্ষতিতে ফেলে। প্রতিটি চাষি যদি সম্ভাবনাকে নিজের ঝুঁকির সীমার সাথে মেলান, তা ১৮ শতাংশে নামে। তাই আমরা হ্যাঁ-না নয়, সম্ভাবনা দিই।" | Innovation, Usefulness |
| 2:45 to 3:00 | Back to **Overview** (or the বাংলা toggle). | "It runs offline, in English and Bangla. It is research software, not an official advisory. Data: CHIRPS from UCSB, ERA5 from Copernicus, and the onset rule is Han et al., 2024. Questions?" | "এটি ইন্টারনেট ছাড়াই চলে, ইংরেজি ও বাংলায়। এটি গবেষণা-সফটওয়্যার, সরকারি পরামর্শ নয়। তথ্য: UCSB-র CHIRPS, Copernicus-এর ERA5, আর বর্ষা শুরুর নিয়ম হান ও সহকর্মী, ২০২৪। কোনো প্রশ্ন?" | Presentation, Usefulness |

Switch the language toggle once, around 2:45, so the judges see the Bangla interface. It costs five seconds and shows the usefulness point better than saying it.

## The 90-second cut

Keep only: **0:00 to 0:25** (the problem), **1:00 to 1:15** (the four forecast boxes), **2:05 to 2:25** (Validation, the 7.4 percent) and **2:25 to 2:45** (Findings, 73 to 18). Skip Decision Lab. End with the closing line.

## Q&A sheet: likely questions and honest answers

| Question | Answer |
|---|---|
| Is this new? Han et al. already wrote the rule. | The onset rule is theirs, and we credit it. What is new is turning it into a forecast probability, adding a field-water and nursery-age model, and testing the decisions, not just the onset dates. |
| How accurate is it? | 7.4 percent better than plain climatology on a standard score, with a range of 2.4 to 12.5. A perfect 15-day forecast would reach about 55 percent, so there is headroom. We do not claim to predict the monsoon a month ahead. |
| Does it beat just planting on 15 June? | Only by a little, and only where rain varies a lot. A simple "sow once the chance passes p*" rule beat a fixed 15 June nursery in just 11 percent of 300 cost draws. Our expected-loss rule matches or beats 15 June at all four sites, and at Rajshahi a perfect 15-day forecast would cut the loss by about 16 percent. That is the headroom a better 2-week forecast could capture. |
| Why do two forecast bars look the same in the Decision Lab? | Open the "Threshold rules versus the expected-loss rule" card. From mid-May the chance of a ponded field is near 1, so a threshold rule always says "sow now", just like a perfect forecast. Planting before 1 July now has a cost, so both lose. The fault is the rule, not the forecast, and the expected-loss rule fixes it. |
| Did you use real forecasts? | We tested them. We added archived CHIRPS-GEFS 10-day rain forecasts for 2000 to 2024. The forecasts have skill on their own, but they added no onset or planting skill on top of our similar-years method. We report that as a null result. |
| Are your onset dates the same as weather-station dates? | No. Ours come from satellite rain (CHIRPS) and run 8 to 27 days later than the station dates in Han et al. Our results hold for satellite data; we never quote them as station dates. |
| Is the data real? | Yes. CHIRPS satellite rain and ERA5, 1981 to 2025, four sites. |
| Are the farmer types real? | No. They are modelled types (field, variety, usual date, risk attitude). They need survey data before we can make targeting claims. |
| Who did what? | Science, data and paper: Zubayer. Dashboard, tests and presentation: Ashfaq. Name the third member's part here. |
| Did you use AI tools? | **Decide as a team and write the answer here before the fair.** Rule 4.1 asks teams to acknowledge outside help. |

## Rehearsal tasks (before 17 Dec)

1. On Onset Forecast, pick one season and issue date where the four boxes tell a clear story (for example a high false-onset chance). Do not rely on the default view (Rajshahi 2019, 8 Jun): its boxes are confusing. Write your pick here: site ______, season ______, date ______.
2. Time the script out loud, twice, with a phone. Aim for 2:50.
3. Practice the language switch and the 90-second cut.
4. Try it with Wi-Fi off and the laptop on battery, once.
5. Ask someone outside the team to watch and say the first sentence they did not understand.

## What this script does not cover

- Slides, the poster and the backup screen recording (other P-7 pieces).
- The time slot and whether the fair gives a screen. Both are unknown until the organizers announce them.
