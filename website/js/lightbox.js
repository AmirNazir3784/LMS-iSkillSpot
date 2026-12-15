(function () {
  var lb = document.getElementById("videoLightbox");
  if (!lb) return;
  var frame = document.getElementById("playerFrame");
  var nameEl = document.getElementById("lbName");
  var closeBtn = document.getElementById("lbClose");
  var placeholder = frame.firstElementChild ? frame.firstElementChild.cloneNode(true) : null;

  function embedUrl(url) {
    if (!url) return "";
    var m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/);
    if (m) return "https://www.youtube.com/embed/" + m[1] + "?autoplay=1&rel=0";
    if (/^https:\/\/(www\.)?facebook\.com\//.test(url)) {
      return "https://www.facebook.com/plugins/video.php?href=" + encodeURIComponent(url) + "&show_text=false&autoplay=true&width=1280&height=720";
    }
    try {
      var parsed = new URL(url);
      if (parsed.protocol === "https:") return parsed.href;
    } catch {
      return "";
    }
    return "";
  }

  function restorePlaceholder() {
    if (placeholder) frame.replaceChildren(placeholder.cloneNode(true));
    else frame.replaceChildren();
  }

  function openPlayer(card) {
    var url = embedUrl(card.getAttribute("data-video") || "");
    var name = card.querySelector(".video-name") || (card.parentElement && card.parentElement.querySelector(".video-name"));
    nameEl.textContent = name ? name.textContent : "";
    if (url) {
      var iframe = document.createElement("iframe");
      iframe.src = url;
      iframe.title = "Student success story video";
      iframe.allow = "autoplay; encrypted-media; picture-in-picture";
      iframe.allowFullscreen = true;
      frame.replaceChildren(iframe);
    } else {
      restorePlaceholder();
    }
    lb.classList.add("open");
    document.body.style.overflow = "hidden";
    closeBtn.focus();
  }

  function closePlayer() {
    lb.classList.remove("open");
    restorePlaceholder();
    document.body.style.overflow = "";
  }

  document.querySelectorAll(".video-card, .story-video").forEach(function (card) {
    card.addEventListener("click", function () { openPlayer(card); });
    card.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openPlayer(card); }
    });
  });

  closeBtn.addEventListener("click", closePlayer);
  lb.addEventListener("click", function (e) { if (e.target === lb) closePlayer(); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && lb.classList.contains("open")) closePlayer();
  });
})();
