"use client";

import Link from "next/link";
import { UtensilsCrossed, ArrowRight } from "lucide-react";

export default function WelcomePage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-b from-blue-50 to-white">
      <div className="text-center max-w-lg px-6">
        <div className="mx-auto w-20 h-20 bg-blue-600 rounded-2xl flex items-center justify-center mb-6">
          <UtensilsCrossed className="text-white" size={40} />
        </div>
        <h1 className="text-4xl font-bold text-gray-900 mb-3">RestaurantOS</h1>
        <p className="text-lg text-gray-500 mb-8">
          Система управління мережею ресторанів. POS, склад, аналітика, персонал
          — все в одному місці.
        </p>
        <Link
          href="/login"
          className="inline-flex items-center gap-2 px-8 py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition text-lg"
        >
          Увійти в систему <ArrowRight size={20} />
        </Link>
      </div>
      <footer className="absolute bottom-6 text-sm text-gray-400">
        &copy; 2026 RestaurantOS. Курсова робота — ІП-44 Дяченко Данило
      </footer>
    </div>
  );
}
