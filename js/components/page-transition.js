// Quản lý hiệu ứng chuyển trang mượt mà (Page Transition Effects) giữa các trang con
export function initPageTransitions() {
  // Đảm bảo trạng thái ban đầu không bị kẹt class page-leaving
  document.body.classList.remove("page-leaving");

  // Hỗ trợ browser back/forward (BFCache)
  window.addEventListener("pageshow", () => {
    document.body.classList.remove("page-leaving");
  });

  // Bắt sự kiện click trên toàn bộ liên kết nội bộ
  document.addEventListener("click", (e) => {
    const link = e.target.closest("a");
    if (!link) return;

    const href = link.getAttribute("href");
    if (!href) return;

    // Bỏ qua các liên kết không chuyển trang hoặc liên kết ngoài
    if (
      href.startsWith("#") ||
      href.startsWith("javascript:") ||
      href.startsWith("mailto:") ||
      href.startsWith("tel:") ||
      link.getAttribute("target") === "_blank" ||
      link.hasAttribute("download")
    ) {
      return;
    }

    try {
      const url = new URL(link.href, window.location.href);
      // Chỉ áp dụng với liên kết cùng trang web
      if (url.origin === window.location.origin) {
        // Nếu chỉ đổi hash trong cùng một trang thì không chạy hiệu ứng
        if (url.pathname === window.location.pathname && url.search === window.location.search && url.hash) {
          return;
        }

        e.preventDefault();
        navigateTo(link.href);
      }
    } catch (err) {
      // Nếu có lỗi parse URL thì để trình duyệt xử lý bình thường
    }
  });
}

// Hàm điều hướng mượt mà với hiệu ứng trượt sang trái & mờ dần
export function navigateTo(url) {
  if (!url) return;
  document.body.classList.add("page-leaving");
  setTimeout(() => {
    window.location.href = url;
  }, 220);
}

// Gắn vào window để các hàm inline hoặc sự kiện onclick có thể dùng trực tiếp
if (typeof window !== "undefined") {
  window.navigateTo = navigateTo;
}
