(function () {
  const bookEl = document.getElementById("book");
  const tocList = document.getElementById("toc-list");
  const toc = document.getElementById("toc");
  const tocToggle = document.getElementById("toc-toggle");
  const randomBtn = document.getElementById("random-entry");
  const langToggle = document.getElementById("lang-toggle");
  const plainLink = document.getElementById("plain-link");

  const copy = {
    uk: {
      html: "uk",
      title: "СПІВБУТТЯ — Тур Тихий",
      toc: "Входи",
      random: "Увійти з будь-якої точки",
      lead: "Порядок — порядок написання, не читання.",
      loading: "Поле збирається…",
      error: "Книгу не вдалося завантажити.",
      other: "EN",
      file: "SPIVBUTTYA.md",
      marker: "## ЗМІСТ",
      epigraph: "Ця книга зіткана зі шрамів",
      testimony: "Свідчення Поля",
      contents: "ЗМІСТ"
    },
    en: {
      html: "en",
      title: "SPIVBUTTYA — Tur Tyhyi",
      toc: "Entries",
      random: "Enter from any point",
      lead: "The order is the order of writing, not of reading.",
      loading: "The field is gathering…",
      error: "The book could not be loaded.",
      other: "UA",
      file: "SPIVBUTTYA.en.md",
      marker: "## CONTENTS",
      epigraph: "This book is woven from scars",
      testimony: "Testimony of the Field",
      contents: "CONTENTS"
    }
  };

  let lang = new URLSearchParams(location.search).get("lang") === "en" ? "en" : "uk";

  function slug(text) {
    return text
      .toLowerCase()
      .replace(/<[^>]+>/g, "")
      .replace(/&[a-z]+;/g, "")
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-+|-+$/g, "");
  }

  function addHeadingIds(html) {
    return html.replace(/<h([1-6])>([\s\S]*?)<\/h\1>/g, function (_, depth, inner) {
      const id = slug(inner);
      if (!id) return "<h" + depth + ">" + inner + "</h" + depth + ">";
      return "<h" + depth + ' id="' + id + '">' + inner + "</h" + depth + ">";
    });
  }

  function collectToc(root) {
    const items = [];
    root.querySelectorAll("h2").forEach(function (heading) {
      const title = heading.textContent.replace(/^\*+|\*+$/g, "").trim();
      if (!heading.id || !title) return;
      items.push({ id: heading.id, title: title });
    });
    return items;
  }

  function renderToc(items) {
    tocList.innerHTML = items
      .map(function (item) {
        return '<a href="#' + item.id + '">' + item.title + "</a>";
      })
      .join("");
  }

  function textOf(node) {
    return (node.textContent || "").replace(/\s+/g, " ").trim();
  }

  function isMark(node) {
    return /T\s*6\s*U\s*9\s*R/.test(textOf(node));
  }

  function isFormula(text) {
    return /→/.test(text) || /^\d(?:→\d)+$/.test(text.replace(/\s/g, ""));
  }

  function isWallet(text) {
    return /^(SOL|ETH|BTC)\b/.test(text) || text === "spivbuttya@icloud.com";
  }

  function endsStanza(text) {
    return /[.!?…:]$/.test(text) || isFormula(text) || isWallet(text);
  }

  function wrapRange(parent, nodes, className) {
    if (!nodes.length) return null;
    const box = document.createElement("section");
    box.className = className;
    parent.insertBefore(box, nodes[0]);
    nodes.forEach(function (node) { box.appendChild(node); });
    return box;
  }

  function markLines(section) {
    const lines = Array.from(section.children);
    lines.forEach(function (node, index) {
      const text = textOf(node);
      if (!text) return;
      if (isMark(node)) node.classList.add("markline");
      const prev = lines[index - 1] ? textOf(lines[index - 1]) : "";
      const next = lines[index + 1] ? textOf(lines[index + 1]) : "";
      if (isWallet(text) || text === "69" || text === "96") node.classList.add("alone");
      if (isFormula(text) && !isFormula(prev) && !isFormula(next)) node.classList.add("alone");
      if (isFormula(text) && (isFormula(prev) || isFormula(next))) {
        node.classList.add("formula-line");
        if (!isFormula(prev)) node.classList.add("formula-start");
        if (!isFormula(next)) node.classList.add("formula-end");
      }
      if (node.querySelector("strong") && text.length < 80) node.classList.add("lead");
      if (endsStanza(text) && index < lines.length - 1) node.classList.add("stanza-end");
      if (/^—/.test(text)) node.classList.add("sign");
    });
  }

  function layoutFront(front, labels) {
    const nodes = Array.from(front.children);
    const markAt = nodes.findIndex(isMark);
    const epigraphAt = nodes.findIndex(function (node) {
      return textOf(node).indexOf(labels.epigraph) === 0;
    });
    const testimonyAt = nodes.findIndex(function (node) {
      return textOf(node) === labels.testimony;
    });

    const titleNodes = markAt === -1 ? [] : nodes.slice(0, markAt + 1);
    const verseNodes = epigraphAt === -1 ? [] : nodes.slice(markAt + 1, epigraphAt);
    const epiEnd = testimonyAt === -1 ? nodes.length : testimonyAt;
    const epigraphNodes = epigraphAt === -1 ? [] : nodes.slice(epigraphAt, epiEnd);
    const dedicationNodes = testimonyAt === -1 ? [] : nodes.slice(testimonyAt);

    const title = wrapRange(front, titleNodes, "title-page");
    const verse = wrapRange(front, verseNodes, "verse");
    const epigraph = wrapRange(front, epigraphNodes, "epigraph");
    const dedication = wrapRange(front, dedicationNodes, "dedication");

    if (title) {
      title.querySelectorAll("p, h1").forEach(function (node, index) {
        if (index === 0) node.classList.add("author");
        if (node.tagName === "H1") node.classList.add("book-title");
        if (node.querySelector("strong") && node.tagName === "P") node.classList.add("subtitle");
        if (node.querySelector("em")) node.classList.add("meta");
        if (isMark(node)) node.classList.add("markline");
      });
    }
    if (verse) markLines(verse);
    if (epigraph) markLines(epigraph);
    if (dedication) markLines(dedication);
  }

  function layoutBody(body, labels) {
    const nodes = Array.from(body.children);
    const contents = nodes.find(function (node) {
      return node.tagName === "H2" && textOf(node) === labels.contents;
    });
    if (contents) {
      contents.classList.add("contents-title");
      const list = contents.nextElementSibling;
      if (list && list.tagName === "UL") list.classList.add("contents-list");
    }

    nodes.forEach(function (node) {
      const text = textOf(node);
      if (/^(CI|СI)\s*≈/.test(text)) node.classList.add("meta-line");
      if (node.tagName === "P" && node.querySelector("strong") && text.length < 90 && !node.querySelector("em")) {
        node.classList.add("axiom");
      }
    });

    const supportAt = nodes.findIndex(function (node) {
      return textOf(node).indexOf("Посилання на Співбуття") === 0 ||
        textOf(node).indexOf("The reference to Spivbuttya") === 0 ||
        textOf(node).indexOf("The link to Spivbuttya") === 0;
    });
    const copyrightAt = nodes.findIndex(function (node) {
      return /^Copyright$/i.test(textOf(node)) || textOf(node) === "Copyright";
    });
    const closingTitleAt = nodes.findIndex(function (node, index) {
      return index > 20 && (textOf(node) === "СПІВБУТТЯ" || textOf(node) === "SPIVBUTTYA");
    });
    const finaleAt = nodes.findIndex(function (node) {
      return textOf(node) === "96";
    });

    if (supportAt !== -1) {
      const end = copyrightAt === -1 ? nodes.length : copyrightAt;
      const block = wrapRange(body, nodes.slice(supportAt, end), "support");
      if (block) markLines(block);
    }
    if (closingTitleAt !== -1) {
      const end = finaleAt === -1 ? nodes.length : finaleAt;
      const block = wrapRange(body, nodes.slice(closingTitleAt, end), "closing-title");
      if (block) markLines(block);
    }
    if (finaleAt !== -1) {
      const fresh = Array.from(body.children);
      const start = fresh.findIndex(function (node) { return textOf(node) === "96"; });
      const block = wrapRange(body, fresh.slice(start), "finale");
      if (block) markLines(block);
    }
  }

  function applyChrome() {
    const t = copy[lang];
    document.documentElement.lang = t.html;
    document.title = t.title;
    tocToggle.textContent = t.toc;
    randomBtn.textContent = t.random;
    langToggle.textContent = t.other;
    document.querySelector(".toc-lead").textContent = t.lead;
    plainLink.href = t.file;
  }

  function loadBook() {
    const t = copy[lang];
    applyChrome();
    bookEl.innerHTML = '<p class="loading">' + t.loading + "</p>";
    fetch(t.file)
      .then(function (response) {
        if (!response.ok) throw new Error("Could not load the book.");
        return response.text();
      })
      .then(function (markdown) {
        const splitAt = markdown.indexOf(t.marker);
        const front = splitAt === -1 ? "" : markdown.slice(0, splitAt);
        const body = splitAt === -1 ? markdown : markdown.slice(splitAt);
        bookEl.innerHTML =
          '<section class="front">' + marked.parse(front) + "</section>" +
          '<section class="body">' + addHeadingIds(marked.parse(body)) + "</section>";
        layoutFront(bookEl.querySelector(".front"), t);
        layoutBody(bookEl.querySelector(".body"), t);
        renderToc(collectToc(bookEl));
      })
      .catch(function () {
        bookEl.innerHTML =
          '<p class="book-error">' + t.error + ' <a href="' + t.file + '">' + t.file + "</a></p>";
      });
  }

  tocToggle.addEventListener("click", function () {
    const open = toc.hasAttribute("hidden");
    if (open) toc.removeAttribute("hidden");
    else toc.setAttribute("hidden", "");
    tocToggle.setAttribute("aria-expanded", String(open));
  });

  randomBtn.addEventListener("click", function () {
    const entries = Array.from(document.querySelectorAll(".book h2"));
    if (!entries.length) return;
    const target = entries[Math.floor(Math.random() * entries.length)];
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  langToggle.addEventListener("click", function () {
    lang = lang === "uk" ? "en" : "uk";
    const url = new URL(location.href);
    if (lang === "en") url.searchParams.set("lang", "en");
    else url.searchParams.delete("lang");
    history.replaceState(null, "", url);
    loadBook();
  });

  loadBook();
})();
