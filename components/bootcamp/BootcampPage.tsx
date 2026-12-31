import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import type { BootcampData } from "@/lib/bootcamp/get";
import { fill, formatDay, localePath, money, whatsappHref } from "@/lib/bootcamp/offer";
import { Checklist } from "./Checklist";
import { Cta } from "./Cta";
import { HeroBoard } from "./HeroBoard";
import { CheckGlyph, CrossGlyph, GiftGlyph, InstagramGlyph, WhatsAppGlyph } from "./Icons";
import { Faq, Programme } from "./Programme";
import { ProjectViz } from "./ProjectViz";
import { Quiz } from "./Quiz";
import { RegisterProvider } from "./Register";
import { StickyCta } from "./StickyCta";
import { Tracker } from "./Tracker";

/**
 * The Data Analytics Bootcamp sales page (/bootcamp, /bootcamp/en). A
 * focused landing page: minimal header, no site navigation, one offer. All
 * copy and offer rules come from BootcampData; nothing here is hard-coded.
 */
/** "Alish Niftaliyev" -> "AN", shown when there is no photo. */
const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toLocaleUpperCase("az"))
    .join("");

export function BootcampPage({ data }: { data: BootcampData }) {
  const { copy: c, settings, offer, locale, testimonials, profile } = data;
  const price = money(offer.price, offer.currency);
  const withSeats = (s: string) => fill(s, { seats: offer.seats ?? "" });
  const closed = offer.phase === "closed";
  const other = locale === "az" ? "en" : "az";
  const includes = c.pricing.includes.filter((i) => !i.bonus || offer.bonus);
  const faq = c.faq.items.map((it) => ({ q: it.q, a: it.bonus && offer.bonus ? `${it.a} ${withSeats(it.bonus)}` : it.a }));
  const stickySub = offer.seatsLeft !== undefined ? fill(c.sticky.left, { left: offer.seatsLeft }) : offer.early ? c.sticky.early : c.sticky.full;

  return (
    <div className="bc" lang={c.meta.htmlLang}>
      <RegisterProvider
        locale={locale}
        copy={{ sheet: c.sheet, form: c.form, messages: c.messages, meta: c.meta, modules: c.programme.modules }}
        contacts={settings.contacts}
        tagSource={settings.tagMessagesWithSource}
        closed={closed}
        formAvailable={data.formAvailable}
      >
        {data.preview ? (
          <div className="bc-preview" role="note">
            <div className="bc-wrap py-2.5">{c.preview.banner}</div>
          </div>
        ) : null}

        <header className="bc-head">
          <div className="bc-wrap flex h-16 items-center justify-between gap-3">
            <Logo variant="light" href={null} />
            <div className="flex items-center gap-1.5 sm:gap-3">
              <a href={localePath(other)} hrefLang={other} lang={other} className="bc-lang" aria-label={c.header.switchLabel}>
                {c.header.switchTo}
              </a>
              <Cta intent="join" placement="header" size="sm" className="bc-num whitespace-nowrap !px-4 sm:!px-[18px]">
                {fill(c.header.cta, { price })}
              </Cta>
            </div>
          </div>
        </header>

        <main id="bc-main">
          {/* Hero */}
          <section className="bc-night bc-hero relative">
            <div className="bc-wrap grid items-center gap-10 pb-16 pt-10 md:pb-24 md:pt-16 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)] lg:gap-14">
              <div>
                <p className="bc-kicker">{c.hero.kicker}</p>
                <h1 className="bc-h1 mt-5 text-white">
                  <span className="block [text-indent:-0.42em]">{c.hero.quote}</span>
                  <span className="block">{c.hero.question}</span>
                </h1>
                <p className="bc-lead mt-6 text-[var(--on-night)]">{c.hero.lead}</p>
                <p className="mt-4 max-w-[52ch] text-[16px] leading-relaxed text-[var(--mist)]">{c.hero.year}</p>
                <div id="bc-hero-cta" className="mt-8 grid gap-3 sm:flex sm:flex-wrap">
                  <Cta intent="join" placement="hero">
                    {c.hero.ctaJoin}
                  </Cta>
                  <Cta intent="free" placement="hero" variant="ghost">
                    {c.hero.ctaFree}
                  </Cta>
                </div>
                {c.hero.trust ? <p className="mt-4 text-[15px] text-[var(--mist)]">{c.hero.trust}</p> : null}
              </div>
              <HeroBoard b={c.board} />
            </div>
          </section>

          {/* Which of these sound familiar? */}
          <section className="bc-sec">
            <div className="bc-wrap grid gap-10 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:gap-16">
              <div>
                <h2 className="bc-h2">{c.checklist.title}</h2>
                <p className="bc-lead bc-muted mt-4">{c.checklist.lead}</p>
              </div>
              <Checklist c={c.checklist} />
            </div>
          </section>

          <section className="bc-sec bc-gold">
            <div className="bc-wrap">
              <h2 className="bc-h2 !max-w-[24ch]">{c.reframe.title}</h2>
              <p className="bc-lead mt-6 !max-w-[64ch]">{c.reframe.text}</p>
            </div>
          </section>

          {/* Objections */}
          <section className="bc-sec">
            <div className="bc-wrap">
              <h2 className="bc-h2">{c.myths.title}</h2>
              <div className="mt-10 grid gap-x-14 md:grid-cols-2">
                {c.myths.items.map((m, i) => (
                  <div key={i} className={`border-t-[3px] border-[var(--night)] pb-9 pt-5 ${i === c.myths.items.length - 1 && c.myths.items.length % 2 ? "md:col-span-2 md:max-w-[calc(50%-1.75rem)]" : ""}`}>
                    <h3 className="bc-h3 !text-[1.3rem]">{m.q}</h3>
                    <p className="bc-muted mt-2.5">{m.a}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Quiz */}
          <section className="bc-sec bc-night" id="test">
            <div className="bc-wrap grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-14">
              <div>
                <h2 className="bc-h2 text-white">{c.quiz.title}</h2>
                <p className="bc-lead bc-muted mt-4">{c.quiz.lead}</p>
              </div>
              <Quiz q={c.quiz} />
            </div>
          </section>

          {/* Programme */}
          <section className="bc-sec bc-paper" id="proqram">
            <div className="bc-wrap">
              <div>
                <h2 className="bc-h2">{c.programme.title}</h2>
                <p className="bc-lead bc-muted mt-4">{c.programme.lead}</p>
                <dl className="m-0 mt-8 grid max-w-[760px] grid-cols-2 gap-x-8 gap-y-5 border-t border-line-strong/60 pt-6 sm:grid-cols-4">
                  {c.programme.facts.map((f) => (
                    <div key={f.label}>
                      <dt className="sr-only">{f.label}</dt>
                      <dd className="m-0">
                        <span className="bc-num block text-[1.7rem] font-[750] leading-none tracking-[-0.03em]">{f.value}</span>
                        <span className="bc-muted mt-1.5 block text-[14px] leading-snug">{f.label}</span>
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
              <div className="mt-10 rounded-[22px] bg-white px-4 shadow-card sm:px-7">
                <Programme p={c.programme} />
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
                <p className="m-0 font-semibold">{c.programme.packageText}</p>
                <Cta intent="modules" placement="programme" variant="line" size="sm">
                  {c.programme.packageCta}
                </Cta>
              </div>
            </div>
          </section>

          {/* Portfolio projects */}
          <section className="bc-sec bc-night">
            <div className="bc-wrap">
              <h2 className="bc-h2 !max-w-[26ch] text-white">{c.projects.title}</h2>
              <p className="bc-lead bc-muted mt-4">{c.projects.lead}</p>
              <ul className="m-0 mt-10 grid list-none gap-5 p-0 sm:grid-cols-2 lg:grid-cols-3">
                {c.projects.items.map((p, i) => (
                  <li key={i} className="bc-card-night p-4 pb-6">
                    <ProjectViz kind={p.visual} />
                    <p className="mt-5 px-1 text-[14.5px] font-semibold text-[var(--gold)]">{p.tool}</p>
                    <h3 className="bc-h3 mt-1 px-1 text-white">{p.title}</h3>
                    <p className="bc-muted mt-2 px-1 text-[16px]">{p.text}</p>
                  </li>
                ))}
              </ul>
              <p className="mt-6 text-[14.5px] text-[var(--mist)]">{c.projects.note}</p>
            </div>
          </section>

          {/* Support */}
          <section className="bc-sec">
            <div className="bc-wrap grid items-center gap-10 md:grid-cols-2 md:gap-16">
              <div>
                <h2 className="bc-h2">{c.support.title}</h2>
                <p className="bc-lead bc-muted mt-4">{c.support.lead}</p>
                <ul className="m-0 mt-6 list-none border-t border-line p-0">
                  {c.support.items.map((it) => (
                    <li key={it.b} className="border-b border-line py-4">
                      <b>{it.b}</b> {it.t}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-[22px] bg-[var(--gold-wash)] p-6 sm:p-8">
                <p className="text-[15px] font-semibold text-[var(--gold-ink)]">{c.support.card.title}</p>
                <pre className="mt-4 overflow-x-auto whitespace-pre-wrap break-words rounded-xl bg-[var(--night)] px-4 py-3.5 font-mono text-[14px] leading-relaxed text-[#ffd99a]">
                  <code>{c.support.card.code}</code>
                </pre>
                <h3 className="bc-h3 mt-6">{c.support.card.whyTitle}</h3>
                <p className="mt-1.5">{c.support.card.why}</p>
                <h3 className="bc-h3 mt-5">{c.support.card.fixTitle}</h3>
                <p className="mt-1.5">{c.support.card.fix}</p>
              </div>
            </div>
          </section>

          {/* Who it is for */}
          <section className="bc-sec bc-paper-2">
            <div className="bc-wrap">
              <h2 className="bc-h2">{c.fit.title}</h2>
              <div className="mt-10 grid gap-10 md:grid-cols-2 md:gap-16">
                <div>
                  <h3 className="bc-h3">{c.fit.yesTitle}</h3>
                  <ul className="m-0 mt-3 list-none p-0">
                    {c.fit.yes.map((t) => (
                      <li key={t} className="flex gap-3 border-b border-line-strong/70 py-3.5">
                        <span className="mt-0.5 grid h-6 w-6 flex-none place-items-center rounded-full bg-[var(--ok)] text-white">
                          <CheckGlyph size={13} />
                        </span>
                        <span>{t}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="bc-h3">{c.fit.noTitle}</h3>
                  <ul className="m-0 mt-3 list-none p-0">
                    {c.fit.no.map((t) => (
                      <li key={t} className="flex gap-3 border-b border-line-strong/70 py-3.5">
                        <span className="mt-0.5 grid h-6 w-6 flex-none place-items-center rounded-full bg-[rgb(var(--fg-muted-rgb))] text-white">
                          <CrossGlyph size={12} />
                        </span>
                        <span>{t}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </section>

          {/* Instructor */}
          <section className="bc-sec">
            <div className="bc-wrap grid gap-10 md:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] md:gap-16">
              <div>
                <h2 className="bc-h2">{c.instructor.title}</h2>
                <div className="mt-8 flex items-center gap-4">
                  {profile.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={profile.photo.url}
                      alt={profile.photo.alt}
                      width={96}
                      height={96}
                      loading="lazy"
                      decoding="async"
                      className="h-24 w-24 flex-none rounded-full bg-[var(--night)] object-cover"
                      data-testid="bc-instructor-photo"
                    />
                  ) : (
                    <span aria-hidden className="grid h-16 w-16 flex-none place-items-center rounded-full bg-[var(--night)] text-[1.35rem] font-[750] tracking-[0.02em] text-[var(--gold)]">
                      {initials(profile.name)}
                    </span>
                  )}
                  <p className="m-0 text-[1.15rem] font-[650] leading-snug">{profile.name}</p>
                </div>
                <div className="bc-lead mt-6 grid gap-4">
                  {c.instructor.paragraphs.map((p) => (
                    <p key={p}>{p}</p>
                  ))}
                </div>
              </div>
              <div className="self-end">
                <h3 className="bc-h3">{c.instructor.credentialsTitle}</h3>
                <ul className="m-0 mt-3 list-none border-t border-line p-0">
                  {c.instructor.credentials.map((t) => (
                    <li key={t} className="bc-muted border-b border-line py-3 text-[16px]">
                      {t}
                    </li>
                  ))}
                </ul>
                {profile.linkedinUrl ? (
                  <a href={profile.linkedinUrl} target="_blank" rel="noopener" className="bc-link mt-5 inline-block font-semibold">
                    {c.instructor.linkedin}
                  </a>
                ) : null}
              </div>
            </div>
          </section>

          {/* Testimonials: real ones only */}
          {testimonials.length ? (
            <section className="bc-sec bc-paper">
              <div className="bc-wrap">
                <h2 className="bc-h2">{c.testimonials.title}</h2>
                <ul className="m-0 mt-10 grid list-none gap-8 p-0 md:grid-cols-2 lg:grid-cols-3">
                  {testimonials.map((t, i) => (
                    <li key={i} className="rounded-[18px] bg-white p-6 shadow-card" data-testid="bc-testimonial">
                      <blockquote className="m-0 text-[17px] leading-relaxed">“{t.quote}”</blockquote>
                      <div className="mt-4 flex items-center gap-3">
                        {t.photo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={t.photo.url} alt="" width={48} height={48} loading="lazy" decoding="async" className="h-12 w-12 flex-none rounded-full object-cover" />
                        ) : null}
                        <div>
                          <p className="m-0 font-semibold">{t.name}</p>
                          {t.role ? <p className="bc-muted m-0 text-[15px]">{t.role}</p> : null}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          ) : data.preview ? (
            <section className="bc-paper py-10">
              <div className="bc-wrap">
                <p className="bc-muted rounded-[16px] border-2 border-dashed border-line-strong p-6 text-[15px]">{c.testimonials.placeholder}</p>
              </div>
            </section>
          ) : null}

          {/* Offer */}
          <section className="bc-sec bc-night" id="qiymet">
            <div className="bc-wrap grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
              <div>
                <h2 className="bc-h2 text-white">{c.pricing.title}</h2>
                <ul className="m-0 mt-7 list-none border-t border-white/15 p-0">
                  {includes.map((it) => (
                    <li key={it.b} className="flex gap-3 border-b border-white/15 py-3.5">
                      <span className={`mt-1 grid h-5 w-5 flex-none place-items-center rounded-full ${it.bonus ? "bg-[var(--gold)] text-[var(--night)]" : "bg-white/15 text-white"}`}>
                        <CheckGlyph size={11} />
                      </span>
                      <span className="text-[var(--on-night)]">
                        <b className="text-white">{withSeats(it.b)}</b> {it.t}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bc-offer" data-bc-nosticky data-testid="bc-offer">
                {closed ? (
                  <>
                    <p className="text-[1.5rem] font-[720] tracking-[-0.02em]">{c.pricing.closedTitle}</p>
                    <p className="bc-muted mt-2">{c.pricing.closedText}</p>
                    <Cta intent="join" placement="pricing" className="mt-6 w-full">
                      {c.pricing.closedCta}
                    </Cta>
                  </>
                ) : (
                  <>
                    <p className="text-[15px] font-semibold text-[var(--gold-ink)]">{offer.early ? c.pricing.earlyLabel : c.pricing.priceLabel}</p>
                    <p className="bc-price mt-2">{price}</p>
                    {offer.early ? (
                      <p className="bc-muted mt-3 text-[16px]">
                        {c.pricing.regularLabel} <span className="bc-strike bc-num">{money(offer.regularPrice, offer.currency)}</span>
                      </p>
                    ) : null}
                    <p className="mt-3 text-[16px]">
                      {offer.early && offer.seats ? <b>{withSeats(c.pricing.earlyNote)} </b> : null}
                      {c.pricing.oneTime}
                      {offer.earlyEndsOn ? ` ${fill(c.pricing.until, { date: formatDay(offer.earlyEndsOn, c) })}` : null}
                      {!offer.early && settings.early.enabled && offer.seats ? ` ${c.pricing.fullNote}` : null}
                    </p>
                    {offer.phase === "upcoming" && offer.startsOn ? (
                      <p className="mt-3 text-[16px] font-semibold" data-testid="bc-opens">
                        {fill(c.pricing.opens, { date: formatDay(offer.startsOn, c) })}
                      </p>
                    ) : null}
                    {offer.bonus ? (
                      <div className="bc-bonus mt-5 flex gap-3 p-4">
                        <GiftGlyph className="mt-0.5 flex-none" />
                        <p className="m-0 text-[15.5px] leading-snug">
                          <b>{withSeats(c.pricing.includes.find((i) => i.bonus)?.b ?? "")}</b> {c.pricing.includes.find((i) => i.bonus)?.t}
                        </p>
                      </div>
                    ) : null}
                    {offer.seatsLeft !== undefined && offer.seats ? (
                      <div className="mt-5">
                        <div className="bc-seats" style={{ ["--n" as string]: offer.seats }} aria-hidden>
                          {Array.from({ length: offer.seats }, (_, i) => (
                            <i key={i} data-taken={i < offer.seats! - offer.seatsLeft!} />
                          ))}
                        </div>
                        <p className="bc-num mt-2 text-[15px] font-semibold">{fill(c.pricing.seatsLeft, { seats: offer.seats, left: offer.seatsLeft })}</p>
                      </div>
                    ) : null}
                    <Cta intent="join" placement="pricing" className="mt-6 w-full">
                      {c.pricing.cta}
                    </Cta>
                    <p className="bc-muted mt-4 text-[14.5px] leading-snug">{c.pricing.release}</p>
                    <div className="mt-4 border-t border-line pt-4">
                      <p className="bc-muted text-[14.5px] leading-snug">{c.pricing.packages}</p>
                      <Cta intent="modules" placement="pricing" variant="line" size="sm" className="mt-3">
                        {c.pricing.packagesCta}
                      </Cta>
                    </div>
                  </>
                )}
              </div>
            </div>
          </section>

          {/* FAQ */}
          <section className="bc-sec">
            <div className="bc-wrap grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
              <h2 className="bc-h2">{c.faq.title}</h2>
              <Faq items={faq} />
            </div>
          </section>

          {/* Final call */}
          <section className="bc-sec bc-gold" data-bc-nosticky>
            <div className="bc-wrap">
              <h2 className="bc-h2 !max-w-[24ch]">{c.final.title}</h2>
              <p className="bc-lead mt-5">{c.final.text}</p>
              <div className="mt-8">
                <Cta intent="join" placement="final" variant="night">
                  {c.final.cta}
                </Cta>
              </div>
              <div className="mt-10 max-w-[62ch] border-t border-[var(--night)]/25 pt-6">
                <p>
                  <b>{c.final.psLabel}</b> {c.final.ps}
                </p>
                <Cta intent="free" placement="ps" variant="line" size="sm" className="mt-4">
                  {c.final.psCta}
                </Cta>
              </div>
            </div>
          </section>
        </main>

        <footer className="bc-night pb-14 pt-10" data-bc-nosticky>
          <div className="bc-wrap flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              <Logo variant="light" href={null} />
              <span className="text-[15px] text-[var(--mist)]">{c.footer.line}</span>
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-[15px]">
              <a href={settings.contacts.instagramProfile} target="_blank" rel="noopener" className="inline-flex min-h-[44px] items-center gap-2 text-white no-underline">
                <InstagramGlyph size={18} /> {c.footer.instagram} {settings.contacts.instagramHandle}
              </a>
              <a href={whatsappHref(settings.contacts.whatsappDigits, c.messages.join)} target="_blank" rel="noopener" className="inline-flex min-h-[44px] items-center gap-2 text-white no-underline">
                <WhatsAppGlyph size={18} /> {c.footer.whatsapp}
              </a>
              <Link href="/" className="inline-flex min-h-[44px] items-center text-[var(--mist)] no-underline hover:text-white">
                {c.footer.site}
              </Link>
            </div>
          </div>
        </footer>

        <StickyCta price={price} sub={stickySub} cta={c.sticky.cta} />
        <Tracker locale={locale} />
      </RegisterProvider>
    </div>
  );
}
