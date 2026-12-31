"use client";

import { useEffect, useRef, useState, useCallback, type ComponentProps } from "react";
import Image from "next/image";
import { Link } from "@/i18n/routing";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { BannerResponse } from "../types/banner.types";
import { useLocale } from "next-intl";
import { getLocalizedField } from "@/features/article/utils/map-article";
import { safePortalHref } from "@/shared/lib/security";

interface HeroSliderProps {
  banners: BannerResponse[];
  /** Tỉ lệ khung ảnh theo nơi đặt */
  frameClassName?: string;
  sizes?: string;
}

export function HeroSlider({
  banners,
  frameClassName = "aspect-[16/9] md:aspect-[2.39/1]",
  sizes = "(min-width: 1700px) 1360px, (min-width: 1024px) 80vw, 92vw",
}: HeroSliderProps) {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true, active: banners.length > 1 });
  const [prevBtnDisabled, setPrevBtnDisabled] = useState(true);
  const [nextBtnDisabled, setNextBtnDisabled] = useState(true);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [scrollSnaps, setScrollSnaps] = useState<number[]>([]);
  const locale = useLocale();
  const isEn = locale === "en";
  const paused = useRef(false);

  const scrollPrev = useCallback(() => emblaApi && emblaApi.scrollPrev(), [emblaApi]);
  const scrollNext = useCallback(() => emblaApi && emblaApi.scrollNext(), [emblaApi]);
  const scrollTo = useCallback((index: number) => emblaApi && emblaApi.scrollTo(index), [emblaApi]);

  const onInit = useCallback((api: NonNullable<typeof emblaApi>) => {
    setScrollSnaps(api.scrollSnapList());
  }, []);

  const onSelect = useCallback((api: NonNullable<typeof emblaApi>) => {
    setSelectedIndex(api.selectedScrollSnap());
    setPrevBtnDisabled(!api.canScrollPrev());
    setNextBtnDisabled(!api.canScrollNext());
  }, []);

  useEffect(() => {
    if (!emblaApi) return;

    const initHandle = requestAnimationFrame(() => {
      onInit(emblaApi);
      onSelect(emblaApi);
    });

    emblaApi.on("reInit", onInit);
    emblaApi.on("reInit", onSelect);
    emblaApi.on("select", onSelect);

    return () => {
      cancelAnimationFrame(initHandle);
      emblaApi.off("reInit", onInit);
      emblaApi.off("reInit", onSelect);
      emblaApi.off("select", onSelect);
    };
  }, [emblaApi, onInit, onSelect]);

  // Tự động chạy slide sau 5 giây
  useEffect(() => {
    if (!emblaApi) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const intervalId = setInterval(() => {
      if (!paused.current) emblaApi.scrollNext();
    }, 5000);
    return () => clearInterval(intervalId);
  }, [emblaApi]);

  // Nếu không có banner nào đang hoạt động, trả về null hoặc ảnh placeholder mặc định
  if (!banners || banners.length === 0) {
    return null;
  }

  return (
    <section
      className="relative w-full overflow-hidden bg-slate-100"
      aria-label={isEn ? "Featured information" : "Thông tin nổi bật"}
      // Đang xem hoặc đang dùng bàn phím thì không tự chuyển ảnh
      onMouseEnter={() => (paused.current = true)}
      onMouseLeave={() => (paused.current = false)}
      onFocus={(event) => (paused.current = event.target.matches(":focus-visible"))}
      onBlur={() => (paused.current = false)}
    >
      <div className="overflow-hidden" ref={emblaRef}>
        <div className="flex">
          {banners.map((banner, index) => {
            const title = getLocalizedField<string>(banner, "title", locale);

            const SlideContent = (
              <div className={`relative w-full ${frameClassName}`}>
                <Image
                  src={banner.desktop_image_object_key}
                  alt={title}
                  fill
                  preload={index === 0}
                  // Ảnh sau chỉ tải khi trình chiếu đã sẵn sàng, kịp trước lúc trượt tới
                  loading={index === 0 ? undefined : scrollSnaps.length ? "eager" : "lazy"}
                  fetchPriority={index === 0 ? "high" : "auto"}
                  sizes={sizes}
                  className="object-cover"
                />
              </div>
            );

            // Xác định href dựa trên target_type mới của Banner
            let internalHref: ComponentProps<typeof Link>["href"] | null = null;
            let externalHref: string | null = null;
            if (banner.target_type === "ARTICLE" && banner.article_id) {
              internalHref = {
                pathname: "/tin-tuc/[slug]" as const,
                params: { slug: banner.article_id },
              };
            } else if (banner.link_url) {
              const safeUrl = safePortalHref(banner.link_url, "#");
              if (safeUrl !== "#") {
                if (/^(https?:|mailto:|tel:)/i.test(safeUrl)) {
                  externalHref = safeUrl;
                } else {
                  internalHref = safeUrl as ComponentProps<typeof Link>["href"];
                }
              }
            }

            if (externalHref) {
              return (
                <a
                  key={banner.id}
                  inert={index !== selectedIndex}
                  href={externalHref}
                  target={banner.open_in_new_tab ? "_blank" : undefined}
                  rel={banner.open_in_new_tab ? "noopener noreferrer" : undefined}
                  className="relative block min-w-0 flex-[0_0_100%]"
                >
                  {SlideContent}
                </a>
              );
            }

            // Nếu banner có link nội bộ, bọc toàn bộ slide bằng thẻ Link
            if (internalHref) {
              return (
                <Link
                  key={banner.id}
                  inert={index !== selectedIndex}
                  href={internalHref}
                  target={banner.open_in_new_tab && banner.target_type !== "ARTICLE" ? "_blank" : undefined}
                  rel={
                    banner.open_in_new_tab && banner.target_type !== "ARTICLE"
                      ? "noopener noreferrer"
                      : undefined
                  }
                  className="relative block min-w-0 flex-[0_0_100%]"
                >
                  {SlideContent}
                </Link>
              );
            }

            return (
              <div key={banner.id} inert={index !== selectedIndex} className="min-w-0 flex-[0_0_100%]">
                {SlideContent}
              </div>
            );
          })}
        </div>
      </div>

      {/* Nút prev / next (Chỉ hiện khi có từ 2 slide) */}
      {banners.length > 1 && (
        <>
          <button
            type="button"
            onClick={scrollPrev}
            disabled={prevBtnDisabled}
            className="absolute top-1/2 left-5 z-10 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-slate-950/35 text-white backdrop-blur-sm transition-colors duration-150 hover:bg-slate-950/60 disabled:pointer-events-none disabled:opacity-30 sm:flex"
            aria-label={isEn ? "Previous image" : "Ảnh trước"}
          >
            <ChevronLeft size={22} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={scrollNext}
            disabled={nextBtnDisabled}
            className="absolute top-1/2 right-5 z-10 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-slate-950/35 text-white backdrop-blur-sm transition-colors duration-150 hover:bg-slate-950/60 disabled:pointer-events-none disabled:opacity-30 sm:flex"
            aria-label={isEn ? "Next image" : "Ảnh sau"}
          >
            <ChevronRight size={22} aria-hidden="true" />
          </button>
        </>
      )}

      {/* Dots navigation */}
      {banners.length > 1 && (
        <div className="absolute bottom-1 left-1/2 z-10 flex -translate-x-1/2 gap-0.5">
          {scrollSnaps.map((_, index) => (
            <button
              type="button"
              key={index}
              onClick={() => scrollTo(index)}
              className="flex size-11 items-center justify-center rounded-full"
              aria-label={isEn ? `Image ${index + 1}` : `Ảnh ${index + 1}`}
              aria-current={index === selectedIndex ? "true" : undefined}
            >
              <span
                className={`h-1.5 rounded-full transition-all duration-200 ${
                  index === selectedIndex ? "w-7 bg-white" : "w-2 bg-white/50"
                }`}
              />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
