import React, { useState, useEffect, useRef } from "react";
import fallbackBannerImage from "../../Assets/home banner.jpg";
import "./CommonHeroBanner.css";

const DEFAULT_FALLBACK_IMAGE = fallbackBannerImage;

const isVideoUrl = (url) => {
  if (!url || typeof url !== "string") return false;
  return /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url) || url.startsWith("blob:") || url.startsWith("data:video");
};

export default function CommonHeroBanner({
  title,
  description,
  details,
  image,
  video,
  ctaText = null,
  onCtaClick,
  tagline = "DISCOVER • BOOK • EXPERIENCE",
  badge,
  fallbackImage,
  titleVariant = "default",
}) {
  const rawVideo = video || (isVideoUrl(image) ? image : null);
  const hasVideo = Boolean(rawVideo && !videoFailed);

  const resolvedFallback = fallbackImage || fallbackBannerImage || DEFAULT_FALLBACK_IMAGE;

  const [videoFailed, setVideoFailed] = useState(false);
  const [imgSrc, setImgSrc] = useState(() =>
    image && !isVideoUrl(image) ? image : resolvedFallback
  );
  const videoRef = useRef(null);
  const bhStageRef = useRef(null);
  const bhTextRef = useRef(null);
  const bhBallRef = useRef(null);

  useEffect(() => {
    if (image && !isVideoUrl(image)) {
      setImgSrc(image);
    } else {
      setImgSrc(resolvedFallback);
    }
  }, [image, resolvedFallback]);

  const hasContent = Boolean(title || description || details || image || video);
  const ctaLabel = ctaText ? String(ctaText).replace(/\s*→\s*$/, "") : "";

  useEffect(() => {
    if (hasVideo && videoRef.current) {
      videoRef.current.muted = true;
      videoRef.current.defaultMuted = true;
      videoRef.current.playsInline = true;
      videoRef.current.play().catch(() => {});
    }
  }, [hasVideo, rawVideo]);

  useEffect(() => {
    if (titleVariant !== "ball-hop" || !hasContent) return undefined;

    const stage = bhStageRef.current;
    const box = bhTextRef.current;
    const ball = bhBallRef.current;
    if (!stage || !box || !ball) return undefined;

    const HOP = 460;
    const spans = Array.from(box.querySelectorAll(".bh-l")).filter((el) => el.textContent.trim());

    const clearAllAnimations = () => {
      ball.getAnimations().forEach((a) => a.cancel());
      spans.forEach((s) => s.getAnimations().forEach((a) => a.cancel()));
    };

    clearAllAnimations();

    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      ball.style.display = "none";
      return undefined;
    }

    ball.style.display = "";

    const startAnimation = () => {
      if (!spans.length) return;
      clearAllAnimations();

      const sr = stage.getBoundingClientRect();
      const size = ball.offsetWidth || 32;
      if (!sr.width) return;

      const pts = spans.map((s) => {
        const r = s.getBoundingClientRect();
        return {
          x: r.left - sr.left + r.width / 2 - size / 2,
          y: r.top - sr.top + r.height * 0.18 - size,
        };
      });

      const forward = pts.map((_, idx) => idx);
      const backward = pts.length > 1
        ? pts.slice(0, -1).map((_, idx) => pts.length - 2 - idx)
        : [0];
      const routeIndices = [...forward, ...backward];
      const hops = routeIndices.length - 1;
      const total = HOP * Math.max(1, hops);
      const frames = [];

      routeIndices.forEach((ptIdx, step) => {
        const p = pts[ptIdx];
        const spinDeg = ptIdx * 240;

        if (step > 0) {
          const prev = pts[routeIndices[step - 1]];
          const midDeg = (routeIndices[step - 1] * 240 + spinDeg) / 2;
          const goingRight = ptIdx >= routeIndices[step - 1];
          frames.push({
            transform: `translate3d(${(prev.x + p.x) / 2}px, ${Math.min(prev.y, p.y) - 105}px, 90px) rotate(${midDeg + (goingRight ? 90 : -90)}deg) scale(1.32)`,
            filter: "drop-shadow(0 22px 14px rgba(0, 0, 0, 0.42))",
            offset: (step - 0.5) / hops,
            easing: "ease-in",
          });
        }

        frames.push({
          transform: `translate3d(${p.x}px, ${p.y}px, 0px) rotate(${spinDeg}deg) scale(1.12, 0.86)`,
          filter: "drop-shadow(0 5px 6px rgba(0, 0, 0, 0.65))",
          offset: step / hops,
          easing: "ease-out",
        });
      });

      if (typeof ball.animate === "function") {
        ball.animate(frames, {
          duration: total,
          iterations: Infinity,
        });
      }

      spans.forEach((s, letterIdx) => {
        if (typeof s.animate !== "function") return;
        const hitSteps = [];
        routeIndices.forEach((ptIdx, step) => {
          if (ptIdx === letterIdx && step < hops) {
            hitSteps.push(step / hops);
          }
        });
        if (!hitSteps.length) return;

        const squashFrames = [];
        hitSteps.forEach((hitOffset) => {
          const squashPeak = Math.min(0.98, hitOffset + 0.045);
          const recoverEnd = Math.min(0.995, hitOffset + 0.11);
          squashFrames.push({ transform: "scale(1, 1)", offset: hitOffset });
          squashFrames.push({ transform: "scale(1.24, 0.72)", offset: squashPeak, easing: "ease-out" });
          squashFrames.push({ transform: "scale(1, 1)", offset: recoverEnd, easing: "ease-in-out" });
        });
        if (squashFrames[0]?.offset > 0) {
          squashFrames.unshift({ transform: "scale(1, 1)", offset: 0 });
        }
        if (squashFrames[squashFrames.length - 1]?.offset < 1) {
          squashFrames.push({ transform: "scale(1, 1)", offset: 1 });
        }

        s.animate(squashFrames, {
          duration: total,
          iterations: Infinity,
        });
      });
    };

    const rafId = requestAnimationFrame(startAnimation);
    const handleResize = () => requestAnimationFrame(startAnimation);
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      clearAllAnimations();
    };
  }, [titleVariant, title, hasContent]);

  if (!hasContent) return null;

  const isCurtain = titleVariant === "curtain";
  const isBounceDrop = titleVariant === "bounce-drop";
  const isBallRoll = titleVariant === "ball-roll";
  const isBallHop = titleVariant === "ball-hop";

  return (
    <section className="hero for-you common-hero-root">
      <div
        ref={isBallHop ? bhStageRef : undefined}
        className={`featured-banner${isCurtain ? " cr-stage go" : ""}${isBallRoll ? " br-stage go" : ""}${isBallHop ? " bh-stage" : ""}`}
      >
        {hasVideo ? (
          <video
            ref={videoRef}
            key={rawVideo}
            className="featured-banner-media"
            autoPlay
            loop
            muted
            defaultMuted
            playsInline
            preload="metadata"
            onError={() => setVideoFailed(true)}
          >
            <source src={rawVideo} type="video/mp4" />
          </video>
        ) : (imgSrc || resolvedFallback) ? (
          <img
            className="featured-banner-media"
            src={imgSrc || resolvedFallback}
            alt={title || "Featured experience"}
            loading="eager"
            onError={() => {
              if (imgSrc !== DEFAULT_FALLBACK_IMAGE) {
                setImgSrc(DEFAULT_FALLBACK_IMAGE);
              }
            }}
          />
        ) : null}

        <div className="featured-banner-overlay" />

        <div className="featured-banner-content">
          {badge && <span className="featured-banner-badge">{badge}</span>}
          {tagline && <span className="featured-banner-tagline">{tagline}</span>}
          {isCurtain ? (
            <h2 className="cr-name">{title}</h2>
          ) : isBounceDrop ? (
            <h2 className="bd-title" aria-label={title}>
              {Array.from(String(title || "")).map((ch, i) => (
                <span
                  key={`${i}-${ch}`}
                  className={ch === " " ? "bd-sp" : "bd-l"}
                  style={ch === " " ? undefined : { "--bd-i": i }}
                  aria-hidden="true"
                >
                  {ch === " " ? "\u00A0" : ch}
                </span>
              ))}
            </h2>
          ) : isBallRoll ? (
            <h2 className="br-wrap">
              <span className="br-text">{title}</span>
              <span className="br-ball" aria-hidden="true">🏀</span>
            </h2>
          ) : isBallHop ? (
            <h2 className="bh-text" ref={bhTextRef} aria-label={title}>
              {Array.from(String(title || "")).map((ch, i) => (
                <span key={`${i}-${ch}`} className="bh-l" aria-hidden="true">
                  {ch}
                </span>
              ))}
            </h2>
          ) : (
            <h2 className="banner-title">{title}</h2>
          )}
          {description && <p className="banner-desc">{description}</p>}
          {details && <p className="banner-details">{details}</p>}
          {ctaText && (
            <button
              type="button"
              className="cta banner-btn"
              onClick={onCtaClick}
            >
              <span className="banner-btn-text">{ctaLabel}</span>
              <span className="banner-btn-icon" aria-hidden="true">→</span>
            </button>
          )}
        </div>

        {isCurtain && (
          <>
            <div className="cr-panel cr-l" aria-hidden="true" />
            <div className="cr-panel cr-r" aria-hidden="true" />
            <div className="cr-val" aria-hidden="true" />
          </>
        )}

        {isBallHop && (
          <span className="bh-ball" ref={bhBallRef} aria-hidden="true">
            🏀
          </span>
        )}
      </div>
    </section>
  );
}

