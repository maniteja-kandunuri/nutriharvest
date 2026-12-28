"use client";

import React from "react";
import { motion } from "framer-motion";
import { Sprout, Scissors, Sun, SearchCheck, PackageCheck, Utensils } from "lucide-react";

const STEPS = [
  {
    num: "01",
    title: "Freshly sourced produce",
    description: "Seasonal fruits, vegetables, and pantry crops selected for suitability and natural quality.",
    icon: Sprout,
  },
  {
    num: "02",
    title: "Preparation and cutting",
    description: "Thoughtful washing, sorting, and uniform cutting designed for consistent dehydration.",
    icon: Scissors,
  },
  {
    num: "03",
    title: "Solar drying and dehydration",
    description: "Gentle moisture removal approaches aimed at preserving colour, aroma, and usability.",
    icon: Sun,
  },
  {
    num: "04",
    title: "Quality inspection",
    description: "Visual and batch checks prior to final grading, milling, or blending.",
    icon: SearchCheck,
  },
  {
    num: "05",
    title: "Packaging",
    description: "Practical food-grade packaging formats suited for retail kitchens and bulk buyers.",
    icon: PackageCheck,
  },
  {
    num: "06",
    title: "Ready-to-use products",
    description: "Versatile powders, flakes, slices, snacks, and dry fruits ready for everyday use.",
    icon: Utensils,
  },
];

export function FromNatureToNutrition({ note }: { note?: string }) {
  return (
    <section className="relative overflow-hidden bg-forest py-20 lg:py-28 text-cream">
      <div className="pointer-events-none absolute inset-0 opacity-15">
        <div className="h-full w-full editorial-grain" />
      </div>
      <div className="nh-container relative">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-14">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-soft">
              Our Story & Approach
            </p>
            <h2 className="mt-3 font-serif text-4xl sm:text-5xl font-medium leading-[1.1] tracking-tight">
              From Nature to Nutrition
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-cream/75">
            {note ||
              "An overview of our intended farm-to-pantry workflow. Specific operational parameters and certifications will be published once formally confirmed."}
          </p>
        </div>

        {/* Desktop horizontal timeline */}
        <div className="hidden lg:block relative">
          <div className="absolute left-0 right-0 top-9 h-px bg-cream/20" />
          <motion.div
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, amount: "some" }}
            transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
            style={{ originX: 0 }}
            className="absolute left-0 right-0 top-9 h-[2px] bg-gradient-to-r from-gold-soft via-gold to-gold-soft/40"
          />
          <div className="grid grid-cols-6 gap-6">
            {STEPS.map((step, i) => {
              const Icon = step.icon;
              return (
                <motion.div
                  key={step.num}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: "some" }}
                  transition={{ duration: 0.55, delay: i * 0.08 }}
                  className="relative flex flex-col"
                >
                  <div className="relative z-10 flex h-[72px] w-[72px] items-center justify-center rounded-2xl border border-gold/40 bg-forest-700 text-gold-soft shadow-lg transition-transform duration-300 hover:-translate-y-1">
                    <Icon className="h-6 w-6 stroke-[1.6]" />
                  </div>
                  <span className="mt-5 text-[11px] font-semibold tracking-[0.18em] text-gold-soft/80">
                    {step.num}
                  </span>
                  <h3 className="mt-1.5 font-serif text-xl font-medium leading-snug text-cream">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-cream/70">
                    {step.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Mobile / tablet vertical timeline */}
        <div className="lg:hidden relative pl-10 space-y-8">
          <div className="absolute left-[19px] top-2 bottom-2 w-px bg-gold/35" />
          {STEPS.map((step, i) => {
            const Icon = step.icon;
            return (
              <motion.div
                key={step.num}
                initial={{ opacity: 0, x: -12 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: "some" }}
                transition={{ duration: 0.45, delay: i * 0.05 }}
                className="relative"
              >
                <div className="absolute -left-10 top-0 flex h-10 w-10 items-center justify-center rounded-xl border border-gold/40 bg-forest-700 text-gold-soft">
                  <Icon className="h-4 w-4" />
                </div>
                <span className="text-[11px] font-semibold tracking-[0.16em] text-gold-soft/80">
                  {step.num}
                </span>
                <h3 className="font-serif text-2xl font-medium text-cream">{step.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-cream/75">{step.description}</p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
