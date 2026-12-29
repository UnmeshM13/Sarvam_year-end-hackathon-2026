"use client";

import React from "react";
import Link from "next/link";
import { Card } from "@/components/Card";
import { Alert } from "@/components/Alert";
import { Button } from "@/components/Button";
import { BottomNav } from "@/components/BottomNav";
import { FOOD_FIRST_BANNER, SUPPLEMENT_GUIDE } from "@/lib/supplements/guide";

export default function SupplementsPage() {
  return (
    <main className="space-y-4 pb-24">
      <header className="pt-2 space-y-1">
        <p className="text-[14px] font-semibold text-primary">Gym Buddy</p>
        <h1 className="text-[28px] font-bold">Supplements Guide</h1>
        <p className="text-[14px] text-muted">
          Short, sourced overview. No brands, no sales links, no steroids, and no personal doses.
        </p>
      </header>

      <Alert variant="success" title={FOOD_FIRST_BANNER.title}>
        {FOOD_FIRST_BANNER.body}
      </Alert>

      <Link href="/diet">
        <Button fullWidth variant="secondary">
          Open Budget Diet Plan (Food First)
        </Button>
      </Link>

      <div className="space-y-3">
        {SUPPLEMENT_GUIDE.map((item) => (
          <Card key={item.id} className="space-y-2.5">
            <h2 className="text-[18px] font-bold text-foreground">{item.name}</h2>

            <div>
              <p className="text-[12px] font-semibold uppercase text-primary">What it is</p>
              <p className="text-[14px] text-foreground">{item.whatItIs}</p>
            </div>

            <div>
              <p className="text-[12px] font-semibold uppercase text-primary">
                Can food replace it?
              </p>
              <p className="text-[14px] text-foreground">{item.foodReplacement}</p>
            </div>

            <div>
              <p className="text-[12px] font-semibold uppercase text-muted">Rough cost</p>
              <p className="text-[14px] text-muted">{item.roughCost}</p>
            </div>

            <div className="rounded-[12px] border border-border bg-bg-deep p-2.5">
              <p className="text-[12px] font-semibold uppercase text-danger">Cautions</p>
              <p className="text-[13px] text-foreground">{item.cautions}</p>
            </div>

            <div className="text-[12px] text-muted">
              Sources:{" "}
              {item.sources.map((s, idx) => (
                <React.Fragment key={s.url}>
                  {idx > 0 ? " · " : ""}
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary underline"
                  >
                    {s.title}
                  </a>
                </React.Fragment>
              ))}
            </div>
          </Card>
        ))}
      </div>

      <BottomNav />
    </main>
  );
}
