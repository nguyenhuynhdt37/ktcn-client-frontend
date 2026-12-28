"use client";

import Image from "next/image";
import { useState } from "react";

interface StaffPortraitProps {
  name: string;
  src?: string | null;
  className?: string;
  sizes?: string;
  priority?: boolean;
}

export function StaffPortrait({ name, src, className = "object-cover", sizes, priority }: StaffPortraitProps) {
  const [failed, setFailed] = useState(false);
  const pointsToPrivateStorage = Boolean(src && /https?:\/\/(localhost|127\.0\.0\.1|minio):9000/i.test(src));

  if (!src || failed || pointsToPrivateStorage) {
    return (
      <div className="relative h-full w-full bg-white" aria-label={name}>
        <Image src="/images/cet-emblem.png" alt="" fill className="object-contain p-[18%]" sizes={sizes} />
      </div>
    );
  }

  return <Image src={src} alt={name} fill className={`${className} bg-white`} sizes={sizes} priority={priority} onError={() => setFailed(true)} />;
}
