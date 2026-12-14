import { Link } from 'react-router-dom';
import { Sparkles, Smartphone, Headphones, ShieldCheck, Zap } from 'lucide-react';

export function LoginShowcase() {
  return (
    <div className="hidden lg:flex lg:col-span-5 bg-gradient-to-br from-blue-900/90 via-slate-900/95 to-indigo-950 p-10 text-white flex-col justify-between relative overflow-hidden border-r border-slate-800/80">
      {/* Subtle Radial Glow inside column */}
      <div className="absolute -top-24 -left-24 w-80 h-80 bg-blue-500/20 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-24 -right-24 w-80 h-80 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none"></div>
    
      {/* Top Brand Logo */}
      <div className="relative z-10">
        <Link to="/" className="inline-flex items-center gap-3 group">
          <img src="/techstore-mark.svg" alt="" className="h-12 w-12 drop-shadow-lg transition-transform duration-300 group-hover:scale-105" />
          <div className="flex flex-col">
            <span className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-white via-blue-100 to-blue-300 bg-clip-text text-transparent">
              TechStore
            </span>
            <span className="text-[10px] uppercase tracking-widest text-blue-300/80 font-semibold">
              Official Electronics
            </span>
          </div>
        </Link>
    
        <div className="mt-12 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/15 border border-blue-400/30 text-blue-300 text-xs font-medium">
            <Sparkles className="w-3.5 h-3.5" />
            Chào mừng bạn trở lại!
          </div>
          <h2 className="text-3xl font-extrabold leading-tight text-white tracking-tight">
            Không gian mua sắm công nghệ đẳng cấp
          </h2>
          <p className="text-slate-300/80 text-sm leading-relaxed">
            Đăng nhập để theo dõi đơn hàng thời gian thực, lưu sản phẩm yêu thích và nhận thông báo ưu đãi độc quyền.
          </p>
        </div>
      </div>
    
      {/* Middle Interactive Mini Cards */}
      <div className="relative z-10 my-8 space-y-3">
        <div className="p-3.5 rounded-2xl bg-slate-800/60 backdrop-blur-md border border-slate-700/60 flex items-center justify-between hover:bg-slate-800/80 transition-all duration-300 group">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-blue-500/20 text-blue-400 group-hover:scale-110 transition-transform">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-white">iPhone 16 Pro Max</p>
              <p className="text-[11px] text-slate-400">Đang có sẵn hàng tại kho</p>
            </div>
          </div>
          <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">
            -15%
          </span>
        </div>
    
        <div className="p-3.5 rounded-2xl bg-slate-800/60 backdrop-blur-md border border-slate-700/60 flex items-center justify-between hover:bg-slate-800/80 transition-all duration-300 group">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-400 group-hover:scale-110 transition-transform">
              <Headphones className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-white">Sony WH-1000XM5</p>
              <p className="text-[11px] text-slate-400">Chống ồn chủ động đỉnh cao</p>
            </div>
          </div>
          <span className="text-xs font-bold text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-md border border-blue-500/20">
            Freeship
          </span>
        </div>
      </div>
    
      {/* Bottom Trust Indicators */}
      <div className="relative z-10 pt-6 border-t border-slate-800/80 space-y-3 text-xs text-slate-300">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Bảo hành chính hãng 1 đổi 1 trong 30 ngày</span>
        </div>
        <div className="flex items-center gap-2.5">
          <Zap className="w-4 h-4 text-amber-400 shrink-0" />
          <span>Giao hàng hỏa tốc trong 2 giờ nội thành</span>
        </div>
      </div>
    </div>
  );
}
