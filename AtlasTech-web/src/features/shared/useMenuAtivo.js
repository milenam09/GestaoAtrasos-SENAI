import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
export function useMenuAtivo() {
  const { pathname } = useLocation();
  const menu = useRef(null);
  useEffect(() => {
    let ativo = true;
    function alinharItemAtual() {
      if (!ativo) return;
      const nav = menu.current;
      const itemAtual = nav?.querySelector('[aria-current="page"]');
      if (!itemAtual) return;
      const item = itemAtual.getBoundingClientRect();
      const painel = nav.getBoundingClientRect();
      if (window.matchMedia("(max-width: 600px)").matches) {
        nav.scrollLeft +=
          item.left - painel.left - (nav.clientWidth - item.width) / 2;
      } else if (nav.scrollHeight > nav.clientHeight) {
        nav.scrollTop +=
          item.top - painel.top - (nav.clientHeight - item.height) / 2;
      }
    }
    alinharItemAtual();
    document.fonts.ready.then(alinharItemAtual);
    window.addEventListener("resize", alinharItemAtual);
    return () => {
      ativo = false;
      window.removeEventListener("resize", alinharItemAtual);
    };
  }, [pathname]);
  return menu;
}
