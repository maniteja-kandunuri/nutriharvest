import React from "react";
import Link from "next/link";
import { ArrowRight, Leaf, ShieldCheck, Sun } from "lucide-react";
import { FromNatureToNutrition } from "@/components/home/FromNatureToNutrition";

export default function AboutPage() {
  return (
    <div>
      <section className="bg-cream-100 border-b border-forest/10 py-16 lg:py-24">
        <div className="nh-container grid gap-12 lg:grid-cols-12 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">
              About NutriHarvest
            </p>
            <h1 className="font-serif text-5xl sm:text-6xl font-medium text-forest leading-[1.05]">
              Nature preserved. Goodness delivered.
            </h1>
            <p className="text-base leading-relaxed text-forest/85">
              NutriHarvest is a modern food-processing brand focused on solar-dried and dehydrated
              fruits, vegetables, powders, flakes, oil-free snacks, and dry fruits.
            </p>
            <p className="text-sm leading-relaxed text-muted">
              Our aim is to make natural ingredients convenient, dependable, and accessible for
              everyday kitchens as well as commercial food businesses. Product specifications,
              certifications, and sourcing details are shared transparently once formally confirmed.
            </p>
            <div className="flex gap-3 pt-2">
              <Link href="/shop" className="nh-btn-primary">
                Explore Catalogue <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/wholesale" className="nh-btn-secondary">
                Wholesale Supply
              </Link>
            </div>
          </div>
          <div className="lg:col-span-6 overflow-hidden rounded-[2rem] border border-forest/10 shadow-lift bg-white">
            <img
              src="/images/process-solar-drying.jpg"
              alt="Solar-drying trays filled with fresh sliced produce"
              className="aspect-[16/10] w-full object-cover"
            />
          </div>
        </div>
      </section>

      <section className="nh-container py-20 grid gap-6 md:grid-cols-3">
        {[
          {
            icon: Leaf,
            title: "Natural Ingredients First",
            body: "Focused on fruits, vegetables, nuts, and culinary blends suited for versatile daily cooking and snacking.",
          },
          {
            icon: Sun,
            title: "Thoughtful Dehydration",
            body: "Designed around solar drying and dehydration practices aimed at convenience, storage stability, and authentic colour.",
          },
          {
            icon: ShieldCheck,
            title: "Honest Transparency",
            body: "We avoid unverified nutritional, organic, or certification claims—technical specs are published only once approved.",
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="nh-card bg-white p-8">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cream-200 text-forest">
                <Icon className="h-6 w-6" />
              </div>
              <h2 className="mt-5 font-serif text-2xl font-semibold text-forest">{item.title}</h2>
              <p className="mt-2 text-sm text-muted leading-relaxed">{item.body}</p>
            </div>
          );
        })}
      </section>

      <FromNatureToNutrition />
    </div>
  );
}
