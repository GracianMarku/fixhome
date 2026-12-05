import Image from "next/image";
import Link from "next/link";

const sectionLinks = [
  { href: "#home", label: "Ballina" },
  { href: "#services", label: "Shërbimet" },
  { href: "#about", label: "Rreth nesh" },
  { href: "#contact", label: "Kontakti" },
];

const services = [
  { title: "Shërbime elektrike", description: "Priza, ndriçim dhe probleme me instalimet elektrike." },
  { title: "Hidraulikë", description: "Rrjedhje, rubineta dhe tubacione të bllokuara." },
  { title: "Pajisje sanitare", description: "Mirëmbajtje dhe riparime në banjë." },
  { title: "Ngrohje dhe klimatizim", description: "Kontroll dhe mirëmbajtje e sistemeve të ngrohjes dhe të klimatizimit." },
  { title: "Pajisje shtëpiake", description: "Diagnostikim dhe riparim i pajisjeve të shtëpisë." },
  { title: "Mirëmbajtje e përgjithshme", description: "Riparime të vogla dhe punë të përditshme në shtëpi." },
  { title: "Shërbime të tjera", description: "Na tregoni çfarë duhet rregulluar nëse kërkesa nuk hyn në kategoritë e tjera." },
];

const steps = [
  { title: "Dërgoni kërkesën", description: "Zgjidhni shërbimin, përshkruani problemin dhe shtoni adresën dhe numrin e telefonit. Mund të bashkëngjitni edhe një foto." },
  { title: "Prisni konfirmimin e terminit", description: "FixHome shqyrton kërkesën. Nëse e pranon, cakton ekipin, datën dhe orën e vizitës." },
  { title: "Ndiqni ecurinë", description: "Në panel mund të shihni gjendjen e kërkesës dhe të merrni njoftime deri në përfundim të punës." },
];

const container = "mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-12";
const sectionTitle = "text-3xl font-semibold tracking-tight sm:text-4xl";
const focus = "rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700";

// Introduce FixHome and let visitors reach the service and sign-in routes.
export default function HomePage() {
  return (
    <div id="home" className="min-h-dvh bg-stone-50 text-stone-950">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:m-3 focus:bg-white focus:p-3">
        Kalo te përmbajtja
      </a>
      <SiteHeader />

      <main id="main-content" tabIndex={-1}>
        <section aria-labelledby="hero-title" className="bg-teal-950 text-white">
          <div className={`${container} grid items-center gap-7 py-10 sm:gap-9 sm:py-14 lg:grid-cols-2 lg:gap-12 lg:py-16`}>
            <div className="max-w-xl">
              <h1 id="hero-title" className="text-balance text-4xl leading-[1.08] font-semibold tracking-tight sm:text-5xl lg:text-6xl">
                Mirëmbajtje dhe riparime për shtëpinë tuaj
              </h1>
              <p className="mt-5 max-w-md text-base leading-7 text-teal-50/85 sm:text-lg">
                Përshkruani problemin, merrni konfirmimin e terminit dhe ndiqni ecurinë e punës në FixHome.
              </p>
              <Link href="/requests/new" prefetch={false} className="mt-7 inline-flex min-h-12 items-center rounded-xl bg-teal-100 px-5 py-3 text-sm font-semibold text-teal-950 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
                Kërko shërbim
              </Link>
              <p className="mt-3 text-sm text-teal-50/80">Formulari i kërkesave është ende në zhvillim.</p>
            </div>
            <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-teal-900 sm:rounded-3xl lg:aspect-[5/4]">
              <Image
                src="/home-maintenance.webp"
                alt="Teknik pranë tubacioneve nën lavaman"
                fill
                sizes="(max-width: 1023px) 100vw, (max-width: 1280px) 48vw, 570px"
                loading="eager"
                fetchPriority="high"
                className="object-cover object-[55%_center]"
              />
            </div>
          </div>
        </section>

        <section id="services" aria-labelledby="services-title" className={`${container} py-12 sm:py-16`}>
          <h2 id="services-title" className={sectionTitle}>Shërbimet tona</h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {services.map(({ title, description }) => (
              <li key={title} className="rounded-2xl border border-stone-200 bg-white p-5">
                <h3 className="font-semibold text-teal-950">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-stone-600">{description}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="process-title" className="border-y border-teal-100 bg-teal-50">
          <div className={`${container} py-12 sm:py-16`}>
            <h2 id="process-title" className={sectionTitle}>Si funksionon?</h2>
            <ol className="mt-7 grid list-decimal gap-6 pl-7 marker:font-semibold marker:text-teal-800 lg:grid-cols-3 lg:gap-10">
              {steps.map(({ title, description }) => (
                <li key={title} className="pl-1">
                  <h3 className="text-lg font-semibold text-teal-950">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-stone-700">{description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <div className={`${container} grid gap-8 py-12 sm:py-16 lg:grid-cols-2 lg:items-start`}>
          <section id="about" aria-labelledby="about-title" className="lg:py-5">
            <h2 id="about-title" className={sectionTitle}>Rreth nesh</h2>
            <p className="mt-4 max-w-lg leading-7 text-stone-700">
              FixHome është një kompani që ofron shërbime mirëmbajtjeje dhe riparimi për shtëpitë. Ne shqyrtojmë kërkesat, caktojmë ekipin e përshtatshëm dhe planifikojmë vizitat.
            </p>
          </section>

          <section id="contact" aria-labelledby="contact-title" className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-7">
            <h2 id="contact-title" className={sectionTitle}>Kontakti</h2>
            <p className="mt-3 text-sm leading-6 text-stone-600">Të dhënat e kontaktit do të publikohen më vonë.</p>
            <dl className="mt-4 divide-y divide-stone-200 text-sm">
              <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-2"><dt className="font-medium">Telefoni</dt><dd className="text-stone-600">[Numri i telefonit]</dd></div>
              <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-2"><dt className="font-medium">Emaili</dt><dd className="text-stone-600">[Adresa e emailit]</dd></div>
              <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-2"><dt className="font-medium">Adresa</dt><dd className="text-stone-600">[Adresa e kompanisë]</dd></div>
            </dl>
          </section>
        </div>
      </main>

      <footer className="border-t border-stone-200 bg-white">
        <div className={`${container} flex flex-wrap items-center justify-between gap-3 py-6 text-sm text-stone-600`}>
          <p><span className="font-semibold text-teal-950">FixHome</span> · Mirëmbajtje dhe riparime për shtëpi</p>
          <a href="#home" className={`${focus} font-medium text-teal-800 hover:underline`}>Kthehu në krye</a>
        </div>
      </footer>
    </div>
  );
}

// Keep public navigation available on narrow screens without a menu toggle.
function SiteHeader() {
  return (
    <header className="border-b border-stone-200 bg-white">
      <nav aria-label="Navigimi kryesor" className={`${container} grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 py-3 md:grid-cols-[1fr_auto_1fr]`}>
        <a href="#home" className={`${focus} col-start-1 row-start-1 w-fit text-2xl font-bold tracking-tight text-teal-900`}>FixHome</a>
        <ul className="col-span-2 row-start-2 flex flex-wrap items-center gap-x-3 gap-y-1 sm:gap-x-5 md:col-span-1 md:col-start-2 md:row-start-1 md:justify-center">
          {sectionLinks.map(({ href, label }) => (
            <li key={href}><a href={href} className={`${focus} block py-2 text-sm font-medium text-stone-700 hover:text-teal-800 hover:underline`}>{label}</a></li>
          ))}
        </ul>
        <Link href="/login" prefetch={false} className={`${focus} col-start-2 row-start-1 inline-flex min-h-11 items-center justify-self-end border border-teal-200 px-4 text-sm font-semibold text-teal-900 hover:bg-teal-50 md:col-start-3`}>
          Kyçu
        </Link>
      </nav>
    </header>
  );
}
