import Image from "next/image";
import { StaffItem } from "../types/lecturer.types";
import { SafeImage } from "@/shared/components/ui/safe-image";
import { Link } from "@/i18n/routing";
import { Building2 } from "lucide-react";

interface StaffHeroProps {
  staff: StaffItem;
  displayName: string;
  credentials: string;
}

export function StaffHero({ staff, displayName, credentials }: StaffHeroProps) {
  return (
    <section
      className="relative isolate overflow-hidden text-white"
      // Same band as the other CET pages: theme gradient + a slowly turning emblem watermark.
      style={{ background: "linear-gradient(110deg, var(--color-brand-blue), var(--color-brand-darkred) 60%, var(--color-brand-red))" }}
    >
      <Image
        src="/images/cet-emblem.png"
        alt=""
        aria-hidden="true"
        width={640}
        height={640}
        className="pointer-events-none absolute -top-28 -right-24 z-10 size-[420px] animate-[spin_120s_linear_infinite] object-contain opacity-[0.09] motion-reduce:animate-none sm:size-[560px]"
      />

      {/* Container */}
      <div className="site-container relative z-20 grid min-h-[46dvh] items-end gap-7 py-10 sm:grid-cols-[220px_1fr] sm:py-14">
        {/* Profile Portrait card */}
        <div className="relative aspect-[4/5] w-40 overflow-hidden rounded-xl border border-white/20 bg-white sm:w-full shadow-md">
          <SafeImage
            src={staff.avatar_object_key || "/images/cet-emblem.png"}
            alt={displayName}
            fill
            className={staff.avatar_object_key ? "object-cover" : "object-contain p-[18%]"}
            sizes="220px"
            priority
          />
        </div>

        {/* Profile Info */}
        <div className="pb-1">
          {staff.position?.name && (
            <p className="text-xs sm:text-sm font-bold uppercase tracking-wider text-white/80">
              {staff.position.name}
            </p>
          )}
          <h1 className="mt-2 max-w-4xl text-3xl font-extrabold leading-[1.15] tracking-tight text-white sm:text-4xl lg:text-5xl drop-shadow-sm">
            {displayName}
          </h1>
          {credentials && (
            <p className="mt-3 text-base sm:text-lg font-bold text-slate-200">
              {credentials}
            </p>
          )}
          {staff.department && (
            <div className="mt-4 pt-1">
              <Link
                href={
                  staff.department.slug === "ban-lanh-dao-vien" || staff.department.slug === "institute-board-of-management"
                    ? "/gioi-thieu/can-bo"
                    : staff.department.slug.startsWith("van-phong")
                      ? "/gioi-thieu"
                      : staff.department.slug.startsWith("khoa-") || staff.department.slug.includes("khoa") || staff.department.slug.startsWith("faculty-")
                        ? { pathname: "/khoa/[slug]", params: { slug: staff.department.slug } }
                        : { pathname: "/bo-mon/[slug]", params: { slug: staff.department.slug } }
                }
                className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 text-xs sm:text-sm font-bold text-white hover:bg-white hover:text-brand-blue hover:border-white transition-all duration-200"
              >
                <Building2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{staff.department.name}</span>
              </Link>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
