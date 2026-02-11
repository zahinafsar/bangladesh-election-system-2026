"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { parties } from "@/lib/parties";

interface ApiData {
  results: Record<string, number>;
  totalVotes: number;
}

export default function Home() {
  const router = useRouter();
  const [selected, setSelected] = useState<string | null>(null);
  const [data, setData] = useState<ApiData | null>(null);

  useEffect(() => {
    fetch("/api/vote")
      .then((r) => r.json())
      .then((d: ApiData) => setData(d))
      .catch(() => setData({ results: {}, totalVotes: 0 }));
  }, []);

  const top3 = useMemo(() => {
    if (!data) return [];
    return parties
      .map((p) => ({ ...p, votes: data.results[p.id] || 0 }))
      .sort((a, b) => b.votes - a.votes)
      .slice(0, 3);
  }, [data]);

  const totalVotes = data?.totalVotes ?? 0;

  function handleVote() {
    if (selected) {
      router.push(`/vote?party=${selected}`);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4">
      {/* Hero */}
      <section className="py-12 text-center sm:py-16">
        <h2 className="text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl">
          Your Voice,{" "}
          <span className="text-bd-green">Your Vote</span>
        </h2>
        <p className="mx-auto mt-3 max-w-md text-gray-500">
          আপনার ভোট আপনার অধিকার — Secure, verified, and transparent digital
          voting for Bangladesh 2026
        </p>

        {/* Participation counter */}
        <div className="mt-8 inline-flex items-center gap-3 rounded-full border border-bd-green/20 bg-bd-green/5 px-6 py-3">
          <span className="relative flex h-3 w-3">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-bd-green opacity-75" />
            <span className="relative inline-flex h-3 w-3 rounded-full bg-bd-green" />
          </span>
          <span className="text-sm text-gray-600">
            <span className="text-lg font-bold text-bd-green">
              {data === null ? "—" : totalVotes.toLocaleString()}
            </span>{" "}
            citizens have voted
          </span>
        </div>

        <div className="mt-8">
          <a
            href="#select"
            className="animate-pulse-glow inline-block rounded-full bg-bd-green px-10 py-4 text-lg font-bold text-white shadow-lg transition-all hover:bg-bd-green-light hover:shadow-xl"
          >
            Cast Your Vote Now
          </a>
        </div>
      </section>

      {/* Top 3 leaderboard */}
      {top3.length > 0 && totalVotes > 0 && (
        <section className="mb-12">
          <h3 className="mb-6 text-center text-sm font-semibold uppercase tracking-widest text-gray-400">
            Current Leaders
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {top3.map((party, i) => {
              const medals = ["#FFD700", "#C0C0C0", "#CD7F32"];
              const ranks = ["1st", "2nd", "3rd"];
              const pct =
                totalVotes > 0
                  ? ((party.votes / totalVotes) * 100).toFixed(1)
                  : "0";
              return (
                <div
                  key={party.id}
                  className="animate-fade-in relative overflow-hidden rounded-2xl border bg-white p-6 text-center shadow-sm transition-all hover:shadow-md"
                  style={{
                    borderColor: medals[i] + "60",
                    animationDelay: `${i * 100}ms`,
                  }}
                >
                  <div
                    className="absolute left-0 top-0 h-1 w-full"
                    style={{ backgroundColor: medals[i] }}
                  />
                  <span
                    className="mb-3 inline-flex h-7 items-center rounded-full px-3 text-xs font-bold text-white"
                    style={{ backgroundColor: medals[i] }}
                  >
                    {ranks[i]}
                  </span>
                  <div className="mx-auto my-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-50 p-2">
                    <Image
                      src={party.symbol}
                      alt={party.name}
                      width={48}
                      height={48}
                      className="h-12 w-12 object-contain"
                    />
                  </div>
                  <p className="font-bold text-foreground">{party.name}</p>
                  <p className="text-xs text-gray-400">{party.nameBn}</p>
                  <div className="mt-3 flex items-baseline justify-center gap-1">
                    <span
                      className="text-2xl font-extrabold"
                      style={{ color: party.color }}
                    >
                      {pct}%
                    </span>
                    <span className="text-xs text-gray-400">
                      ({party.votes} votes)
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Party selection */}
      <section id="select" className="scroll-mt-6 pb-28">
        <div className="mb-6 text-center">
          <h3 className="text-2xl font-bold text-foreground">
            Select Your Party
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            আপনার পছন্দের দল নির্বাচন করুন
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {parties.map((party) => (
            <button
              key={party.id}
              onClick={() => setSelected(party.id)}
              className={`animate-fade-in flex items-center gap-4 rounded-xl border-2 p-4 text-left transition-all hover:shadow-md ${
                selected === party.id
                  ? "border-bd-green bg-bd-green/5 shadow-md"
                  : "border-gray-200 bg-white hover:border-gray-300"
              }`}
            >
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl p-1.5"
                style={{ backgroundColor: party.color + "15" }}
              >
                <Image
                  src={party.symbol}
                  alt={party.name}
                  width={36}
                  height={36}
                  className="h-9 w-9 object-contain"
                />
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-foreground">{party.name}</p>
                <p className="text-sm text-gray-500">{party.nameBn}</p>
              </div>
              {selected === party.id && (
                <div className="ml-auto shrink-0">
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-bd-green text-white">
                    ✓
                  </div>
                </div>
              )}
            </button>
          ))}
        </div>
      </section>

      {/* Sticky bottom vote bar */}
      <div
        className={`fixed bottom-0 left-0 right-0 z-50 transition-all duration-300 ${
          selected
            ? "translate-y-0 opacity-100"
            : "pointer-events-none translate-y-full opacity-0"
        }`}
      >
        <div className="border-t border-gray-200 bg-white/90 px-4 py-4 backdrop-blur-lg">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
            {selected && (
              <div className="flex items-center gap-3">
                <Image
                  src={
                    parties.find((p) => p.id === selected)?.symbol ||
                    "/symbols/bnp.svg"
                  }
                  alt=""
                  width={28}
                  height={28}
                  className="h-7 w-7 object-contain"
                />
                <span className="text-sm font-medium text-gray-600">
                  {parties.find((p) => p.id === selected)?.name}
                </span>
              </div>
            )}
            <button
              onClick={handleVote}
              className="ml-auto rounded-full bg-bd-green px-8 py-3 text-base font-bold text-white shadow-lg transition-all hover:bg-bd-green-light hover:shadow-xl active:scale-95"
            >
              Proceed to Vote →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
