import { Link } from 'react-router-dom';
import { Sparkles, Tag, ShieldCheck, Truck } from 'lucide-react';

export function RegisterShowcase() {
  return (
    <div className="hidden lg:flex lg:col-span-5 bg-gradient-to-br from-blue-900/90 via-slate-900/95 to-indigo-950 p-10 text-white flex-col justify-between relative overflow-hidden border-r border-slate-800/80">
      {/* Subtle Radial Glow */}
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
            Đặc quyền thành viên mới
          </div>
          <h2 className="text-3xl font-extrabold leading-tight text-white tracking-tight">
            Gia nhập cộng đồng yêu công nghệ
          </h2>
          <p className="text-slate-300/80 text-sm leading-relaxed">
            Đăng ký tài khoản trong 30 giây để nhận ngay voucher giảm 15% cho đơn hàng đầu tiên cùng vô vàn ưu đãi độc quyền.
          </p>
        </div>
      </div>
    
      {/* Middle Perk Badges */}
      <div className="relative z-10 my-6 space-y-3">
        <div className="p-3.5 rounded-2xl bg-slate-800/60 backdrop-blur-md border border-slate-700/60 flex items-center gap-3.5 hover:bg-slate-800/80 transition-all duration-300">
          <div className="p-2 rounded-xl bg-blue-500/20 text-blue-400">
            <Tag className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-white">Voucher 15% Chào bạn mới</p>
            <p className="text-[11px] text-slate-400">Áp dụng cho mọi sản phẩm laptop, mobile, phụ kiện</p>
          </div>
        </div>
    
        <div className="p-3.5 rounded-2xl bg-slate-800/60 backdrop-blur-md border border-slate-700/60 flex items-center gap-3.5 hover:bg-slate-800/80 transition-all duration-300">
          <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-white">Chính Hãng 100%</p>
            <p className="text-[11px] text-slate-400">Bảo hành 1 đổi 1 & hỗ trợ kỹ thuật trọn đời</p>
          </div>
        </div>
    
        <div className="p-3.5 rounded-2xl bg-slate-800/60 backdrop-blur-md border border-slate-700/60 flex items-center gap-3.5 hover:bg-slate-800/80 transition-all duration-300">
          <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-400">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-white">Giao Hàng Siêu Tốc 2H</p>
            <p className="text-[11px] text-slate-400">Miễn phí vận chuyển cho đơn hàng từ 500.000đ</p>
          </div>
        </div>
      </div>
    
      {/* Bottom Social Proof */}
      <div className="relative z-10 pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <div className="flex -space-x-1.5">
            <div className="w-6 h-6 rounded-full bg-blue-500 border border-slate-900 flex items-center justify-center text-[10px] font-bold text-white">A</div>
            <div className="w-6 h-6 rounded-full bg-indigo-500 border border-slate-900 flex items-center justify-center text-[10px] font-bold text-white">B</div>
            <div className="w-6 h-6 rounded-full bg-purple-500 border border-slate-900 flex items-center justify-center text-[10px] font-bold text-white">C</div>
          </div>
          <span>50,000+ thành viên tin dùng</span>
        </div>
        <div className="flex items-center gap-1 text-amber-400 font-semibold">
          <span>★ 4.9/5</span>
        </div>
      </div>
    </div>
  );
}
