"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { parties } from "@/lib/parties";



interface ResultsData {
  results: Record<string, number>;
  totalVotes: number;
}

export default function ResultsPage() {
  const [data, setData] = useState<ResultsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchResults() {
      try {
        const res = await fetch("/api/vote");
        const json = await res.json();
        setData(json);
      } catch {
        setData({ results: {}, totalVotes: 0 });
      } finally {
        setLoading(false);
      }
    }

    fetchResults();
    const interval = setInterval(fetchResults, 5000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-bd-green border-t-transparent" />
      </div>
    );
  }

  const totalVotes = data?.totalVotes || 0;

  const partyResults = parties
    .map((party) => ({
      ...party,
      votes: data?.results[party.id] || 0,
      percentage: totalVotes > 0
        ? ((data?.results[party.id] || 0) / totalVotes) * 100
        : 0,
    }))
    .sort((a, b) => b.votes - a.votes);

  const maxVotes = Math.max(...partyResults.map((p) => p.votes), 1);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-8 text-center">
        <h2 className="mb-2 text-2xl font-bold text-foreground">
          Election Results
        </h2>
        <p className="text-gray-500">নির্বাচনের ফলাফল — Live Tally</p>
      </div>

      {/* Summary cards */}
      <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-4 text-center">
          <p className="text-3xl font-bold text-bd-green">{totalVotes}</p>
          <p className="text-sm text-gray-500">Total Votes</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 text-center">
          <p className="text-3xl font-bold text-bd-green">{parties.length}</p>
          <p className="text-sm text-gray-500">Parties</p>
        </div>
        <div className="col-span-2 rounded-xl border border-gray-200 bg-white p-4 text-center sm:col-span-1">
          <div className="flex justify-center">
            {partyResults[0]?.votes > 0 ? (
              <Image
                src={partyResults[0].symbol}
                alt={partyResults[0].name}
                width={40}
                height={40}
                className="h-10 w-10 object-contain"
              />
            ) : (
              <span className="text-3xl font-bold text-bd-green">—</span>
            )}
          </div>
          <p className="text-sm text-gray-500">Leading</p>
        </div>
      </div>

      {/* Results list */}
      <div className="space-y-3">
        {partyResults.map((party, index) => (
          <div
            key={party.id}
            className="animate-fade-in rounded-xl border border-gray-200 bg-white p-4 transition-all hover:shadow-sm"
            style={{ animationDelay: `${index * 50}ms` }}
          >
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Image
                  src={party.symbol}
                  alt={party.name}
                  width={32}
                  height={32}
                  className="h-8 w-8 object-contain"
                />
                <div>
                  <p className="font-semibold text-foreground">{party.name}</p>
                  <p className="text-xs text-gray-400">{party.nameBn}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold" style={{ color: party.color }}>
                  {party.votes}
                </p>
                <p className="text-xs text-gray-400">
                  {party.percentage.toFixed(1)}%
                </p>
              </div>
            </div>
            {/* Progress bar */}
            <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">
              <div
                className="h-full rounded-full transition-all duration-700 ease-out"
                style={{
                  width: `${totalVotes > 0 ? (party.votes / maxVotes) * 100 : 0}%`,
                  backgroundColor: party.color,
                }}
              />
            </div>
          </div>
        ))}
      </div>

      {totalVotes === 0 && (
        <div className="mt-8 rounded-xl border-2 border-dashed border-gray-300 p-8 text-center">
          <p className="text-4xl">🗳️</p>
          <p className="mt-2 text-lg font-semibold text-gray-500">
            No votes yet
          </p>
          <p className="text-sm text-gray-400">
            Be the first to cast your vote!
          </p>
          <a
            href="/"
            className="mt-4 inline-block rounded-full bg-bd-green px-6 py-2 font-semibold text-white hover:bg-bd-green-light"
          >
            Vote Now
          </a>
        </div>
      )}

      <p className="mt-6 text-center text-xs text-gray-400">
        Results auto-refresh every 5 seconds
      </p>
    </div>
  );
}
