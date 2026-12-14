import { bannerSlides } from '../homeBanners';
import { ArrowRight, ShieldCheck, Sparkles, Truck, PackageCheck } from 'lucide-react';

interface Props {
  activeBanner: (typeof bannerSlides)[number];
  activeBannerIndex: number;
  navigate: (to: string) => void;
  showBanner: (index: number) => void;
}

export function HomePromotions({
  activeBanner,
  activeBannerIndex,
  navigate,
  showBanner,
}: Props) {
  return (
    <section className="bg-[#f5f7fb] pb-6 pt-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div
          className="relative isolate min-h-[440px] overflow-hidden rounded-[28px] bg-[#061B36] shadow-[0_24px_70px_-30px_rgba(15,23,42,0.65)] sm:min-h-[420px]"
          role="region"
          aria-roledescription="carousel"
          aria-label="Ưu đãi nổi bật của TechStore"
        >
          <img
            key={activeBanner.image}
            src={activeBanner.image}
            alt={activeBanner.imageAlt}
            className="absolute inset-0 h-full w-full animate-[banner-slide-enter_500ms_ease-out] object-cover object-center md:left-[39%] md:w-[61%]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#061B36] via-[#061B36]/80 to-[#061B36]/10 md:bg-gradient-to-r md:from-[#061B36] md:via-[#061B36]/90 md:to-transparent" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_82%_15%,rgba(56,189,248,0.35),transparent_32%)]" />
    
          <div
            key={activeBanner.title}
            className="banner-slide-enter relative z-10 flex min-h-[440px] flex-col justify-center px-6 pb-20 pt-10 sm:px-12 md:min-h-[420px] md:w-[68%] md:px-14 md:pb-16"
            role="group"
            aria-roledescription="slide"
            aria-label={`${activeBannerIndex + 1} trên ${bannerSlides.length}`}
          >
            <div className="mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.16em] text-blue-100 backdrop-blur-md sm:text-[11px]">
              <Sparkles className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
              {activeBanner.eyebrow}
            </div>
            <p className="mb-2 text-sm font-semibold tracking-wide text-sky-200">TECHSTORE — CÔNG NGHỆ TRONG TẦM TAY</p>
            <h1 className="max-w-[13ch] text-4xl font-extrabold leading-[1.06] tracking-tight text-white sm:text-5xl md:text-[54px]">
              {activeBanner.title}
            </h1>
            <p className="mt-5 max-w-md text-sm leading-6 text-blue-100 sm:text-base">
              {activeBanner.description}
            </p>
            <button
              type="button"
              onClick={() => {
                if (activeBanner.productLink) navigate(activeBanner.productLink);
              }}
              className="mt-7 inline-flex h-12 w-fit items-center gap-3 rounded-xl bg-white px-6 text-sm font-extrabold tracking-wide text-[#075985] shadow-lg shadow-black/20 transition hover:-translate-y-0.5 hover:bg-sky-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-300/60"
              aria-label={`Mua ngay: ${activeBanner.title}`}
            >
              MUA NGAY <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
    
          <div className="absolute bottom-4 left-0 right-0 z-20 flex justify-center sm:bottom-6">
            <div className="flex items-center gap-2" aria-label="Chọn banner">
              {bannerSlides.map((slide, index) => (
                <button
                  key={slide.title}
                  type="button"
                  onClick={() => showBanner(index)}
                  className={`h-2.5 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                    activeBannerIndex === index ? 'w-8 bg-white' : 'w-2.5 bg-white/45 hover:bg-white/75'
                  }`}
                  aria-label={`Hiển thị banner ${index + 1}`}
                  aria-current={activeBannerIndex === index ? 'true' : undefined}
                />
              ))}
            </div>
          </div>
        </div>
    
        <div className="mt-5 grid overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm sm:grid-cols-2 lg:grid-cols-4">
          {[
            [Truck, 'Giao nhanh 2H', 'Nội thành HN,TP.HCM'],
            [ShieldCheck, 'Chính hãng 100%', 'Bảo hành 6-12 tháng'],
            [PackageCheck, 'Bảo hành uy tín', 'Đổi mới trong 30 ngày'],
            [PackageCheck, 'Trả góp 0%', 'Thủ tục đơn giản nhanh chóng'],
          ].map(([Icon, title, description]) => (
            <div key={String(title)} className="flex items-center gap-3 border-b border-slate-100 px-5 py-4 last:border-b-0 sm:border-r sm:border-b-0">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-50 text-[#1b64c7]">
                {typeof Icon !== 'string' && <Icon className="h-5 w-5" />}
              </div>
              <div>
                <strong className="block text-xs text-slate-800">{String(title)}</strong>
                <span className="mt-1 block text-[10px] text-slate-400">{String(description)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
