// Quiz Prompt Maker
// Reads the form and writes a ready-made prompt for an AI.

var MAX_QUESTIONS = 300;   // highest number of questions allowed
var LONG_QUIZ = 50;        // above this, ask for short explanations so everything fits in one reply

// Short way to get an element
function get(id) {
  return document.getElementById(id);
}

// ---------- Texts used inside the prompt ----------

var TYPE_TEXT = {
  mcq: "MCQ with 4 options (A, B, C, D). Exactly one option is correct.",
  tf: "True/False. Two options only: True and False.",
  multi: "Multiple Select with 4 options. One or more options can be correct. " +
    "A question gets full marks only if I select exactly all correct options.",
  mixed: "Mixed: about 70% MCQ (4 options, one correct), 15% True/False and 15% Multiple Select " +
    "(4 options, one or more correct)."
};

var LANG_TEXT = {
  english: "English",
  hindi: "Hindi (Devanagari script)",
  both: "BOTH English and Hindi (Devanagari script). Write every question, every option and every explanation " +
    "in both languages: English first, then Hindi."
};

var TARGET_HINT = {
  syllabus: "Syllabus upload ya paste karo. AI use padhkar tumhare liye final quiz prompt khud likhega. Photo ya scan wali file ho to use AI ke chat mein attach karo aur neeche wala tick lagao.",
  claude: "Claude ek clickable quiz (artifact) banayega. Koi API key nahi chahiye.",
  chatgpt: "ChatGPT Canvas mein live CBT exam banayega. Canvas option dikhe to on karo.",
  gemini: "Gemini Canvas mein live CBT exam banayega. Canvas option dikhe to on karo.",
};

var STEPS = {
  syllabus: [
    "Prompt Copy Karo dabao.",
    "Claude, ChatGPT ya Gemini mein naya chat kholo.",
    "Syllabus agar upload ya paste kar diya hai to seedha prompt paste karo. Nahi to apni file (PDF / photo) AI ke chat mein attach karo aur prompt paste karo.",
    "AI summary aur ek code box mein final prompt dega. Us final prompt ko copy karo.",
    "Naya chat kholo aur final prompt paste karo. Tumhara quiz ban jayega."
  ],
  claude: [
    "Prompt Copy Karo dabao.",
    "claude.ai kholo aur naya chat shuru karo.",
    "Prompt paste karo. Syllabus file ho to saath mein attach karo.",
    "Claude quiz banayega. Use kholo aur test do."
  ],
  chatgpt: [
    "Prompt Copy Karo dabao.",
    "chatgpt.com kholo aur naya chat shuru karo.",
    "Canvas option dikhe to on karo, phir prompt paste karo. Syllabus file ho to saath mein attach karo.",
    "Preview mein Start Test dabao. Preview na chale to AI ki quiz.html file save karke Chrome mein kholo."
  ],
  gemini: [
    "Prompt Copy Karo dabao.",
    "gemini.google.com kholo aur naya chat shuru karo.",
    "Canvas option dikhe to on karo, phir prompt paste karo. Syllabus file ho to saath mein attach karo.",
    "Preview mein Start Test dabao. Preview na chale to AI ki quiz.html file save karke Chrome mein kholo."
  ]
};

// ---------- Read the form ----------

function readForm() {
  return {
    target: get("target").value,
    finalTarget: get("finalTarget").value,
    planMode: false,
    topic: get("topic").value.trim(),
    syllabus: get("syllabus").value.trim(),
    attached: get("attached").checked,
    count: Number(get("count").value),
    minutes: Number(get("minutes").value),
    level: get("level").value,
    qtype: get("qtype").value,
    lang: get("lang").value,
    correct: Number(get("markCorrect").value),
    wrong: Math.abs(Number(get("markWrong").value)),
    blank: Number(get("markBlank").value)
  };
}

// Check the form. Returns a message, or "" if all is fine.
function checkForm(s) {
  if (s.target === "syllabus") {
    if (s.syllabus === "" && !s.attached) {
      return "Syllabus upload ya paste karo, ya tick lagao ki file AI ke chat mein attach karoge.";
    }
  } else if (s.topic === "" && s.syllabus === "" && !s.attached) {
    return "Topic likho ya syllabus do.";
  }
  if (!Number.isInteger(s.count) || s.count < 1 || s.count > MAX_QUESTIONS) {
    return "Questions 1 se " + MAX_QUESTIONS + " ke beech rakho.";
  }
  if (!(s.minutes >= 1)) {
    return "Time kam se kam 1 minute rakho.";
  }
  if (!(s.correct > 0)) {
    return "Sahi jawab ke marks 0 se zyada rakho.";
  }
  return "";
}

// ---------- Build pieces of the prompt ----------

function settingsBlock(s) {
  var lines = [];
  lines.push("TEST SETTINGS");
  if (s.topic !== "") {
    lines.push("- Topic: " + s.topic);
  }
  lines.push("- Number of questions: " + s.count);
  lines.push("- Total time: " + s.minutes + " minutes");
  lines.push("- Difficulty: " + s.level);
  lines.push("- Question type: " + TYPE_TEXT[s.qtype]);
  lines.push("- Language: " + LANG_TEXT[s.lang]);
  lines.push("- Marking: correct answer +" + s.correct + ", wrong answer -" + s.wrong +
    ", unanswered " + (s.blank >= 0 ? "+" : "") + s.blank + " (total marks " + (s.count * s.correct) + ")");
  return lines.join("\n");
}

function syllabusBlock(s) {
  var lines = [];
  // In syllabus mode the AI fills in the plan from my file
  if (s.planMode) {
    lines.push("SYLLABUS PLAN (questions per subtopic):");
    lines.push("<<SYLLABUS PLAN: replace this whole line with the real list of units and subtopics from my syllabus, " +
      "with the number of questions for each>>");
    lines.push("Make questions only from these subtopics.");
    return lines.join("\n");
  }
  if (s.syllabus !== "") {
    lines.push("SYLLABUS (make questions only from this):");
    lines.push(s.syllabus);
  }
  if (s.attached) {
    lines.push("My syllabus is attached as a file. Read it and make questions only from it.");
  }
  if (lines.length === 0) {
    lines.push("No syllabus is given. Cover the important parts of the topic. " +
      "Do not invent official syllabus details.");
  }
  return lines.join("\n");
}

function qualityBlock(s) {
  var lines = [];
  lines.push("QUESTION RULES");
  lines.push("- Split the topic or syllabus into subtopics and spread the questions fairly across them.");
  lines.push("- Mix definitions, concepts, applications and practical questions.");
  lines.push("- No repeated questions. Stay inside the syllabus.");
  lines.push("- Write every question yourself and check each correct answer carefully before you use it.");
  var explainIn = {
    english: "English",
    hindi: "Hindi",
    both: "both English and Hindi (English first, then Hindi)"
  };
  lines.push("- Give a clear explanation for every answer in " + explainIn[s.lang] + ".");
  lines.push("- If you are not sure about a fact, make the question simpler instead of guessing.");
  return lines.join("\n");
}

// All questions must come in one go, never in sets
function oneSetRule(s) {
  var rule = "Give all " + s.count + " questions together in ONE set, in this single reply. " +
    "Do not split them into sets, parts or batches, and do not wait for me to say \"next\".";
  if (s.count > LONG_QUIZ) {
    rule += " Keep each explanation to one short sentence so that all " + s.count + " questions fit.";
  }
  return rule;
}

// Prompt that asks the AI to build a full clickable quiz
function appPrompt(s) {
  var out = [];
  var tool = {
    claude: "Make it as ONE interactive HTML artifact, so that the exam runs on screen.",
    chatgpt: "Make it in Canvas as ONE HTML app and open the Preview, so that the exam runs on screen.",
    gemini: "Make it in Canvas as ONE HTML app and open the Preview, so that the exam runs on screen."
  }[s.target];

  out.push("Act as an expert exam creator. Create a LIVE, INTERACTIVE CBT EXAM that I can take right here in this chat.");
  out.push("I do not want to read or copy code. I want the running exam on screen.");
  out.push("All details are given below. Do NOT ask me any questions. Start right away.");
  out.push("");
  out.push(settingsBlock(s));
  out.push("");
  out.push(syllabusBlock(s));
  out.push("");
  out.push(qualityBlock(s));
  out.push("");
  out.push("BUILD");
  out.push(tool);
  out.push("- Put all questions inside the page as a JavaScript array. Each item: " +
    '{ topic, type: "mcq" | "tf" | "multi", question, options: [...], answer: index (or an array of indexes for "multi"), explanation }.');
  if (s.lang === "both") {
    out.push("- Every question, every option and every explanation must have BOTH an English and a Hindi text " +
      "(for example fields like question_en, question_hi, options_en, options_hi, explanation_en, explanation_hi). " +
      "Show both languages together on the screen: English first, Hindi below it. Use a font that shows Devanagari properly.");
  }
  out.push("- No API calls, no external libraries, no login.");
  out.push("- Keep the test state in JavaScript variables. Do not rely on localStorage.");
  out.push("- " + oneSetRule(s));
  out.push("- Write every question in full inside the array. No placeholders, sample-only data or comments like \"add more questions here\".");
  out.push("");
  out.push("TEST SCREEN");
  out.push("- One question at a time with clickable options. Highlight the selected option.");
  out.push("- Buttons: Save & Next, Previous, Clear Response, Mark for Review, Submit Test (ask \"Are you sure?\" first).");
  out.push("- A question palette with all question numbers. Clicking a number jumps to that question.");
  out.push("  Different colours for: Not visited, Not answered, Answered, Marked for review, Answered and marked.");
  out.push("- A countdown timer at the top. It starts when I click Start Test, never resets when I change question, " +
    "and submits the test by itself at zero.");
  out.push("- A dashboard: total, attempted, remaining, marked, time left and a progress bar.");
  out.push("- Never show correct answers during the test.");
  out.push("");
  out.push("RESULT (after submit or when time is over)");
  out.push("- Use my marking scheme. Show: final score, total marks, percentage, correct, incorrect, unanswered, " +
    "accuracy, time taken, topic-wise performance, strong topics, weak topics and an overall preparation assessment.");
  out.push("- Then an answer review of every question: question, all options, my answer, the correct answer, " +
    "status (Correct green, Incorrect red, Unanswered yellow) and the explanation.");
  out.push("");
  out.push("DESIGN");
  out.push("- Clean, modern CBT look. Works on desktop and mobile. Big readable text, visible timer, " +
    "colourful but professional. No unnecessary animation.");
  out.push("");
  out.push("QUALITY");
  out.push("- Every button must work. Timer, navigation, saving answers and scoring (including negative marking) must be correct.");
  out.push("- No decorative or unfinished controls.");
  out.push("- Check the scoring logic before you give it to me.");
  out.push("");
  out.push("Do not paste the code in the chat. When you are done, tell me in two lines how to start the exam and how many questions it has.");
  if (s.target !== "claude") {
    out.push("Only if you cannot show a running preview, tell me that first, then give one complete quiz.html file.");
  }
  return out.join("\n");
}

// Prompt for syllabus mode: the AI reads my file and writes the final prompt
function metaPrompt(s) {
  var f = {};
  for (var key in s) {
    f[key] = s[key];
  }
  f.target = s.finalTarget;
  f.planMode = true;
  var template = appPrompt(f);

  var out = [];
  out.push("Act as an expert exam designer and prompt writer.");
  out.push("");
  if (s.attached && s.syllabus !== "") {
    out.push("I have attached my syllabus as a file (PDF or photo). I also pasted its text below.");
  } else if (s.attached) {
    out.push("I have attached my syllabus as a file (PDF or photo).");
  } else {
    out.push("My syllabus text is pasted below.");
  }
  out.push("Your job is NOT to make the quiz. Your job is to read my syllabus and write ONE ready-to-use prompt " +
    "that I will paste into a fresh chat to get my quiz.");
  out.push("");
  out.push("STEP 1: READ THE SYLLABUS");
  out.push("- Read the whole syllabus (the file and/or the text below). Find the subject or exam name, the units or chapters, the subtopics, " +
    "and any marks, weightage or exam pattern that is written in it.");
  out.push("- Use only what is written in the syllabus. Do not invent syllabus items or weightage.");
  out.push("- If the syllabus is empty or you cannot read it, tell me and stop.");
  out.push("");
  out.push("STEP 2: PLAN THE QUESTIONS");
  out.push("- List the subtopics. Split exactly " + s.count + " questions across them.");
  out.push("- If the syllabus gives weightage or marks, split in that proportion. Otherwise split equally.");
  out.push("- The counts must add up to exactly " + s.count + ".");
  out.push("");
  out.push("STEP 3: WRITE THE FINAL PROMPT");
  out.push("- Copy the template below word for word.");
  out.push("- Replace only the line that starts with <<SYLLABUS PLAN with the real list, one item per line, " +
    "like: Unit name > Subtopic: 5 questions.");
  out.push("- Do not change my settings. The new chat will not have my file or this text, so the final prompt must be complete on its own.");
  out.push("");
  out.push("YOUR REPLY MUST HAVE ONLY TWO PARTS");
  out.push("Part A: a short summary: the subject, the units you found, and a small table of questions per subtopic.");
  out.push("Part B: the final prompt, inside ONE code block, so I can copy it.");
  out.push("Do not make the quiz. Do not write anything after the code block.");
  if (s.syllabus !== "") {
    out.push("");
    out.push("MY SYLLABUS TEXT:");
    out.push(s.syllabus);
  }
  out.push("");
  out.push("TEMPLATE START");
  out.push(template);
  out.push("TEMPLATE END");
  return out.join("\n");
}

// ---------- Show everything ----------

function showSteps(target) {
  var list = get("stepList");
  list.innerHTML = "";
  STEPS[target].forEach(function (text) {
    var li = document.createElement("li");
    li.textContent = text;
    list.appendChild(li);
  });
}

function update() {
  var s = readForm();

  // Syllabus mode: pick where the final quiz is made
  var syllabusMode = s.target === "syllabus";
  get("finalWrap").className = syllabusMode ? "show" : "";
  get("attachedText").textContent = syllabusMode
    ? "Syllabus file (PDF / photo) main AI ke chat mein attach karunga"
    : "Syllabus file (PDF / photo) main AI ko attach karunga";
  var hintKey = syllabusMode ? "syllabus" : s.target;

  get("targetHint").textContent = TARGET_HINT[hintKey];
  showSteps(hintKey);

  var problem = checkForm(s);
  var status = get("status");
  var output = get("output");

  if (problem !== "") {
    status.textContent = problem;
    status.className = "";
    output.value = "";
    get("charCount").textContent = "";
    return;
  }

  status.textContent = "Prompt tayyar hai.";
  status.className = "good";
  if (syllabusMode) {
    output.value = metaPrompt(s);
  } else {
    output.value = appPrompt(s);
  }
  get("charCount").textContent = output.value.length + " characters";
}

// ---------- Buttons ----------

function copyPrompt() {
  var output = get("output");
  var button = get("copyBtn");
  if (output.value === "") {
    return;
  }

  function done() {
    button.textContent = "Copy ho gaya!";
    button.classList.add("done");
    setTimeout(function () {
      button.textContent = "Prompt Copy Karo";
      button.classList.remove("done");
    }, 2000);
  }

  // Old way works everywhere, new way works on secure pages
  function oldWay() {
    output.select();
    try {
      document.execCommand("copy");
      done();
    } catch (e) {
      get("status").textContent = "Copy nahi hua. Box mein click karo, Ctrl+A aur Ctrl+C dabao.";
      get("status").className = "";
    }
  }

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(output.value).then(done, oldWay);
  } else {
    oldWay();
  }
}

function downloadPrompt() {
  var output = get("output");
  if (output.value === "") {
    return;
  }
  var blob = new Blob([output.value], { type: "text/plain" });
  var link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "quiz-prompt.txt";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
}

function autoTime() {
  var count = Number(get("count").value);
  if (count >= 1) {
    get("minutes").value = count;
    update();
  }
}

function resetForm() {
  get("form").reset();
  fileMessage("", false);
  update();
}

// ---------- Read an uploaded syllabus ----------

var MAX_FILE_MB = 10;
var MAX_SYLLABUS_CHARS = 100000;

function fileMessage(text, bad) {
  get("fileStatus").textContent = text;
  get("fileStatus").className = bad ? "fileStatus bad" : "fileStatus";
}

// Take the text out of a PDF, page by page
async function readPdf(file) {
  if (typeof pdfjsLib === "undefined") {
    throw new Error("PDF reader load nahi hua. Internet check karo ya syllabus paste karo.");
  }
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js";

  var pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
  var text = "";
  for (var page = 1; page <= pdf.numPages; page++) {
    var content = await (await pdf.getPage(page)).getTextContent();
    content.items.forEach(function (item) {
      text += item.str + (item.hasEOL ? "\n" : " ");
    });
    text += "\n";
  }
  return text;
}

async function loadSyllabusFile() {
  var file = get("syllabusFile").files[0];
  if (!file) {
    fileMessage("", false);
    return;
  }

  var name = file.name.toLowerCase();
  if (!name.endsWith(".txt") && !name.endsWith(".pdf")) {
    fileMessage("Sirf .txt ya .pdf file upload karo. Photo ko seedha AI ke chat mein attach karo.", true);
    return;
  }
  if (file.size > MAX_FILE_MB * 1024 * 1024) {
    fileMessage("File " + MAX_FILE_MB + " MB se chhoti rakho.", true);
    return;
  }

  fileMessage("File padh raha hai...", false);
  try {
    var text = name.endsWith(".txt") ? await file.text() : await readPdf(file);

    // Clean extra spaces and blank lines
    text = text.replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n").trim();

    if (text.length < 20) {
      fileMessage("Is file mein text nahi mila (shayad scan ya photo hai). Use seedha AI ke chat mein attach karo aur tick lagao.", true);
      return;
    }

    var cut = text.length > MAX_SYLLABUS_CHARS;
    if (cut) {
      text = text.slice(0, MAX_SYLLABUS_CHARS);
    }

    get("syllabus").value = text;
    get("attached").checked = false;   // the text is in the prompt now
    fileMessage(cut
      ? "Syllabus bahut lamba tha. Pehle " + MAX_SYLLABUS_CHARS + " characters liye gaye."
      : "Syllabus mil gaya (" + text.length + " characters). Neeche check kar lo.", cut);
    update();
  } catch (e) {
    fileMessage("File nahi padh paya: " + e.message, true);
  }
}

// ---------- Dark / light mode ----------
// Dark is the default. The choice is remembered in this browser.

function setTheme(light) {
  document.body.classList.toggle("light", light);
  get("themeBtn").textContent = light ? "Dark mode" : "Light mode";
  try {
    localStorage.setItem("quizPromptTheme", light ? "light" : "dark");
  } catch (e) {
    // Saving is optional. The page works without it.
  }
}

function startTheme() {
  var saved = "dark";
  try {
    saved = localStorage.getItem("quizPromptTheme") || "dark";
  } catch (e) {
    saved = "dark";
  }
  setTheme(saved === "light");
}

// ---------- Start ----------

get("form").addEventListener("input", update);
get("form").addEventListener("change", update);
get("syllabusFile").addEventListener("change", loadSyllabusFile);
get("themeBtn").onclick = function () {
  setTheme(!document.body.classList.contains("light"));
};
get("copyBtn").onclick = copyPrompt;
get("downloadBtn").onclick = downloadPrompt;
get("autoTime").onclick = autoTime;
get("resetBtn").onclick = resetForm;

startTheme();
update();
