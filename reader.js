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
      marker: "## ЗМІСТ"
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
      marker: "## CONTENTS"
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
        const frontHtml = marked.parse(front);
        const bodyHtml = addHeadingIds(marked.parse(body));
        bookEl.innerHTML =
          '<section class="front">' + frontHtml + "</section>" +
          '<section class="body">' + bodyHtml + "</section>";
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
