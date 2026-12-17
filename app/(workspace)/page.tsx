import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getAvailableCategories } from "@/lib/customer-requests";
import { categoryLabel } from "@/lib/request-labels";

const services: Record<string, { description: string; path: string }> = {
  "Electrical": {
    description: "Priza, ndriçim dhe probleme me instalimet elektrike.",
    path: "M14 2 4 14h7l-1 8 10-12h-7z",
  },
  "Plumbing": {
    description: "Rrjedhje, rubineta dhe tubacione të bllokuara.",
    path: "M12 2S5 10 5 15a7 7 0 0 0 14 0c0-5-7-13-7-13ZM9 15q0 3 3 3",
  },
  "Sanitary": {
    description: "Mirëmbajtje dhe riparime në banjë.",
    path: "M2 12h20M4 12V5a3 3 0 0 1 6 0M8 6h4M3 12l1 4q1 3 4 3h8q3 0 4-3l1-4M6 19v2m12-2v2",
  },
  "Heating and Air Conditioning": {
    description: "Kontroll dhe mirëmbajtje e sistemeve të ngrohjes dhe të klimatizimit.",
    path: "M3 8h12a3 3 0 1 0-3-3M2 12h17a2 2 0 1 0-2-2M4 16h10a3 3 0 1 1-3 3",
  },
  "Household Appliances": {
    description: "Diagnostikim dhe riparim i pajisjeve të shtëpisë.",
    path: "M5 2h14v20H5zM5 7h14M8 4.5h1M16 14a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  },
  "General Maintenance": {
    description: "Riparime të vogla dhe punë të përditshme në shtëpi.",
    path: "M21 5l-4 4-2-2 4-4a6 6 0 0 0-8 7L3 18a2 2 0 0 0 3 3l8-8a6 6 0 0 0 7-8Z",
  },
};

const steps = [
  { title: "Dërgoni kërkesën", description: "Zgjidhni shërbimin, përshkruani problemin dhe shtoni adresën dhe numrin e telefonit. Mund të bashkëngjitni edhe një foto." },
  { title: "Prisni konfirmimin e vizitës", description: "FixHome shqyrton kërkesën. Nëse e pranon, cakton ekipin, datën dhe orën e vizitës." },
  { title: "Ndiqni ecurinë", description: "Te “Kërkesat e mia” mund të shihni gjendjen e kërkesës dhe të merrni njoftime deri në përfundim të punës." },
];

const container = "mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-12";
const sectionTitle = "text-3xl font-semibold tracking-tight sm:text-4xl";

// Pair the live category IDs with local artwork and Albanian descriptions.
export default async function HomePage() {
  const user = await getCurrentUser();
  if (user?.role === "Admin") redirect("/dashboard");
  if (user && !user.profileComplete) redirect("/complete-profile");
  const categories = await getAvailableCategories();

  return (
    <div>
      <section aria-labelledby="hero-title" className="bg-teal-950 text-white">
        <div className={`${container} grid items-center gap-7 py-10 sm:gap-9 sm:py-14 lg:grid-cols-2 lg:gap-12 lg:py-16`}>
          <div className="max-w-xl">
            <h1 id="hero-title" className="text-balance text-4xl leading-[1.08] font-semibold tracking-tight sm:text-5xl lg:text-6xl">
              Çdo problem në shtëpi, një zgjidhje.
            </h1>
            <p className="mt-5 max-w-md text-base leading-7 text-teal-50/85 sm:text-lg">
              Raportoni problemin tuaj dhe ekipi ynë kujdeset për riparimin.
            </p>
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
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map(({ id, name }) => {
            const service = services[name];
            const title = categoryLabel(name);
            return (
              <li key={id} className="flex flex-col rounded-2xl border border-stone-200 bg-white p-5">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
                  strokeLinecap="round" strokeLinejoin="round" className="mb-4 size-12 rounded-xl bg-teal-50 p-2.5 text-teal-800">
                  <path d={service.path} />
                </svg>
                <h3 className="font-semibold text-teal-950">{title}</h3>
                <p className="mt-2 mb-5 text-sm leading-6 text-stone-600">{service.description}</p>
                <Link href={`/requests/new?category=${id}`} prefetch={false}
                  className="mt-auto rounded-xl border border-teal-200 px-3 py-3 text-center text-sm font-semibold text-teal-900 hover:bg-teal-50">
                  Kërko këtë shërbim<span className="sr-only"> — {title}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section id="how-it-works" aria-labelledby="process-title" className="border-y border-teal-100 bg-teal-50">
        <div className={`${container} py-12 sm:py-16`}>
          <h2 id="about" className={sectionTitle}>Rreth nesh</h2>
          <p className="mt-4 max-w-2xl leading-7 text-stone-700">
            FixHome ofron mirëmbajtje dhe riparime për shtëpinë tuaj në Prishtinë.
            Ekipi ynë shqyrton kërkesën, planifikon vizitën dhe ju njofton për ecurinë e punës.
          </p>
          <h3 id="process-title" className="mt-8 text-2xl font-semibold">Si funksionon?</h3>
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

      <section id="contact" aria-labelledby="contact-title" className={`${container} py-12 sm:py-16`}>
        <div className="grid gap-5 rounded-2xl border border-stone-200 bg-white p-5 sm:p-7 lg:grid-cols-2 lg:items-start lg:gap-12">
          <div>
            <h2 id="contact-title" className={sectionTitle}>Kontakti</h2>
          </div>
          <dl className="divide-y divide-stone-200 text-sm">
            <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-2"><dt className="font-medium">Telefoni</dt><dd className="text-stone-600">+38349111222</dd></div>
            <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-2"><dt className="font-medium">Emaili</dt><dd className="text-stone-600">fixhome@gmail.com</dd></div>
            <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-2"><dt className="font-medium">Adresa</dt><dd className="text-stone-600">Prishtine, Kosove</dd></div>
          </dl>
        </div>
      </section>
    </div>
  );
}
