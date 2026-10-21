import { Fragment } from "react";

import { tools } from "@/data/tools.local";

// Короткий список для бігучки — перші інструменти каталогу.
const ITEMS = tools.slice(0, 7).map((tool) => tool.name.toUpperCase());

export function Marquee() {
  return (
    <section className="marquee" aria-label="Приклади доступних інструментів">
      <div className="marquee-track">
        {/* Два однакові проходи: рух на -50% проходить рівно один, тож цикл безшовний. */}
        {[0, 1].map((copy) => (
          <div className="marquee-run" key={copy} aria-hidden={copy === 1}>
            {ITEMS.map((item) => (
              <Fragment key={item}>
                <span className="marquee-item">{item}</span>
                <i className="marquee-sep">✦</i>
              </Fragment>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
