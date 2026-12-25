import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Brain,
  Compass,
  FileCheck2,
  GraduationCap,
  Shield,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useVigil } from '../store/VigilContext';

const RUBRIC_SUMMARY = [
  { title: 'Hiểu người dùng & đặt lại vấn đề', weight: '1,5 điểm' },
  { title: 'Vận dụng tưởng tượng & sáng tạo', weight: '2,5 điểm' },
  { title: 'Căn cứ tâm lý học', weight: '2,0 điểm' },
  { title: 'Phù hợp và an toàn', weight: '1,0 điểm' },
  { title: 'Quá trình trao đổi & hoàn thiện', weight: '1,5 điểm' },
  { title: 'Sản phẩm và trình bày', weight: '1,5 điểm' },
];

export const AboutPage: React.FC = () => {
  const { setActivePage } = useVigil();
  return (
    <div className="space-y-6">
      {/* HUST Academic Hero */}
      <div className="vigil-card overflow-hidden">
        <div className="h-2 bg-[#BD1933]" />
        <div className="p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#BD1933] text-white shadow-sm">
                <Shield className="h-8 w-8" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-[#BD1933] px-2.5 py-0.5 text-[0.75rem] font-bold tracking-wide text-white">
                    ĐẠI HỌC BÁCH KHOA HÀ NỘI – HUST
                  </span>
                  <span className="rounded border border-cyan-500/40 bg-cyan-500/12 px-2 py-0.5 text-[0.75rem] font-semibold text-cyan-700 dark:text-cyan-300">
                    ED3280 · TÂM LÝ HỌC ỨNG DỤNG
                  </span>
                </div>
                <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight">
                  VIGIL – Trạm trực thông minh hỗ trợ chống ngủ gật
                </h2>
                <p className="text-sm font-semibold text-cyan-600 dark:text-cyan-400">
                  Detect Early. Rest on Time. Stay Safe.
                </p>
              </div>
            </div>

            <div className="vigil-card-elevated px-4 py-3 text-xs space-y-1 min-w-[230px]">
              <div className="flex items-center gap-1.5 font-bold text-[#BD1933] dark:text-rose-300">
                <GraduationCap className="h-4 w-4" />
                Thông tin học phần
              </div>
              <div><strong>Nhóm thực hiện:</strong> Nhóm 07</div>
              <div><strong>Giảng viên:</strong> Phạm Mạnh Hà</div>
              <div><strong>Học phần:</strong> ED3280 – Tâm lý học ứng dụng</div>
              <div><strong>Bối cảnh:</strong> Phòng điều khiển &amp; giám sát ca đêm</div>
            </div>
          </div>

          {/* Core Philosophy Quote */}
          <blockquote className="rounded-xl bg-[var(--vigil-surface-elevated)] p-5 text-base font-bold leading-relaxed">
            &ldquo;VIGIL không giúp con người làm việc lâu hơn bất chấp mệt mỏi, mà giúp họ nhận
            biết giới hạn của bản thân và hành động an toàn đúng lúc.&rdquo;
          </blockquote>
        </div>
      </div>

      {/* Research Objectives + Psychological Basis */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="vigil-card p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold">
            <BookOpen className="h-4 w-4 text-cyan-500" />
            Mục tiêu nghiên cứu
          </div>
          <ul className="list-disc pl-4 space-y-2 text-sm leading-relaxed text-[var(--vigil-text-muted)]">
            <li>
              Đặt lại vấn đề chống ngủ gật cho nhân viên trực phòng điều khiển ca đêm theo hướng lấy
              con người làm trung tâm (Human-Centered &amp; Human Factors Engineering).
            </li>
            <li>
              Vận dụng các phương pháp tư duy sáng tạo (SCAMPER, TRIZ) để chuyển hóa ý tưởng vòng
              rung đánh thức sang giải pháp phòng ngừa sớm và hỗ trợ nghỉ ngơi an toàn.
            </li>
            <li>
              Xây dựng bản mẫu web tương tác chạy hoàn toàn cục bộ giúp minh họa trực quan các quy
              luật tâm lý học nhận thức, máy trạng thái 4 mức, quy trình bàn giao ca trực và ghi nhận
              thử nghiệm Think Aloud.
            </li>
          </ul>
        </div>

        <div className="vigil-card p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold">
            <Brain className="h-4 w-4 text-cyan-500" />
            Tóm tắt cơ sở Tâm lý học ứng dụng
          </div>
          <ul className="list-disc pl-4 space-y-2 text-sm leading-relaxed text-[var(--vigil-text-muted)]">
            <li>
              <strong>Vigilance Decrement:</strong> Can thiệp sớm bằng lịch nghỉ linh hoạt trước khi
              hiệu suất phát hiện tín hiệu sụt giảm nghiêm trọng.
            </li>
            <li>
              <strong>Quy luật Yerkes–Dodson:</strong> Tránh kích thích đột ngột gây giật mình và đẩy
              hoạt hóa lên quá mức.
            </li>
            <li>
              <strong>Alarm Fatigue &amp; Automation Trust:</strong> Lọc nhiễu đa chỉ báo, giải thích
              lý do và minh bạch trạng thái GRAY – Không đủ dữ liệu.
            </li>
            <li>
              <strong>Situational Awareness &amp; Kênh chú ý:</strong> Hỗ trợ tri giác → hiểu → dự
              đoán mà không cạnh tranh quá mức với màn hình giám sát chính.
            </li>
          </ul>
        </div>
      </div>

      {/* Four Core Safety Requirements (Separate Mandatory Gates) */}
      <div className="vigil-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold">
            <ShieldCheck className="h-4 w-4 text-emerald-500" aria-hidden="true" />
            Cổng 4 yêu cầu an toàn bắt buộc của VIGIL (Không bù bằng điểm giao diện)
          </div>
          <span className="rounded border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
            Bản mẫu học thuật — chưa tự khẳng định &ldquo;đáp ứng an toàn&rdquo; công nghiệp
          </span>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4 text-xs">
          {[
            {
              num: '01',
              title: 'Không chống lại sinh lý bằng kích thích ép thức',
              desc: 'Không dùng nhấp nháy hay rung giật ép người trực cố thức làm tiếp; bộ âm WAV tự tổng hợp chỉ dùng để phân cấp cảnh báo hướng tới bàn giao & nghỉ ngơi (không phải âm chứng nhận IEC/ISA/SCADA và cần thử khả dụng trong học phần).',
            },
            {
              num: '02',
              title: 'Không suy luận đơn lẻ & không báo an toàn giả',
              desc: 'Không kết luận buồn ngủ từ 1 chỉ báo đơn lẻ; khi camera bị che/tắt phải báo GRAY – Không đủ dữ liệu.',
            },
            {
              num: '03',
              title: 'Bàn giao có xác nhận người tiếp nhận',
              desc: 'Tuyệt đối không tự ý đánh dấu hoàn thành bàn giao; chỉ hoàn tất khi có đồng nghiệp xác nhận đủ 4 hạng mục.',
            },
            {
              num: '04',
              title: 'Quyền riêng tư & trung thực học thuật',
              desc: 'Camera mặc định tắt, xử lý 100% cục bộ không lưu ảnh/video, tách bạch dữ liệu DEMO với dữ liệu thực.',
            },
          ].map((item) => (
            <div key={item.num} className="vigil-card-elevated p-4 space-y-1.5">
              <span className="font-mono-tabular text-xs font-extrabold text-[#BD1933] dark:text-rose-300">
                YÊU CẦU AN TOÀN #{item.num}
              </span>
              <h4 className="text-sm font-bold leading-snug">{item.title}</h4>
              <p className="leading-relaxed text-[var(--vigil-text-muted)]">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Roadmap & AI Disclosure */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="vigil-card p-5 space-y-3 text-xs">
          <div className="flex items-center gap-2 text-sm font-bold">
            <Compass className="h-4 w-4 text-cyan-500" />
            Hướng phát triển tiếp theo (Ngoài phạm vi bản mẫu môn học)
          </div>
          <ul className="list-disc pl-4 space-y-1.5 leading-relaxed text-[var(--vigil-text-muted)]">
            <li>
              Thử nghiệm bài bản theo quy trình đạo đức nghiên cứu với mẫu người tham gia đa dạng
              trong điều kiện ánh sáng phòng điều khiển mô phỏng.
            </li>
            <li>
              Hiệu chỉnh và kiểm định thống kê các ngưỡng EAR/MAR/PERCLOS cá nhân hóa kết hợp cảm
              biến hồng ngoại (IR) chống chói kính và hoạt động tốt trong phòng tối.
            </li>
            <li>
              Tích hợp quy trình điều phối nhân sự và tiêu chuẩn an toàn lao động thực tế tại doanh
              nghiệp sau khi vượt qua kiểm định độc lập.
            </li>
          </ul>
        </div>

        <div className="vigil-card p-5 space-y-3 text-xs">
          <div className="flex items-center gap-2 text-sm font-bold">
            <Sparkles className="h-4 w-4 text-amber-500" />
            Khai báo minh bạch về sử dụng AI
          </div>
          <p className="leading-relaxed text-[var(--vigil-text-muted)]">
            Trong quá trình xây dựng bản mẫu phần mềm trình diễn cho học phần ED3280, công cụ AI hỗ
            trợ lập trình được sử dụng để phát triển giao diện web tương tác (React, TypeScript,
            Tailwind CSS, Recharts, MediaPipe Face Landmarker), kiểm thử phần mềm và hoàn thiện tài
            liệu kỹ thuật.
          </p>
          <p className="leading-relaxed text-[var(--vigil-text-muted)]">
            <strong>Nguyên tắc trung thực học thuật:</strong> Ứng dụng không tự động tạo ý tưởng
            nhóm, không tự điền phiếu chấm điểm ma trận và không bịa đặt số liệu thử nghiệm Think
            Aloud. Toàn bộ hoạt động đóng góp ý tưởng, biểu quyết nhóm, bản mẫu giấy và thử nghiệm
            lớp học phải do 8 thành viên Nhóm 07 trực tiếp thực hiện và ghi nhận.
          </p>
        </div>
      </div>

      {/* Concise Section 7 Rubric Summary with direct jump to Reports checklist (avoids table duplication) */}
      <div className="vigil-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileCheck2 className="h-4 w-4 text-[#BD1933]" />
            <div>
              <h3 className="text-sm font-bold">Cấu trúc đối chiếu Tiêu chí Mục 7 (Tổng 10 điểm)</h3>
              <p className="text-sm text-[var(--vigil-text-muted)]">
                Theo dõi chi tiết từng minh chứng thực tế đã nhập và các hạng mục nhóm cần bổ sung tại
                trang Báo cáo.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActivePage('reports')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#BD1933] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#a1152b]"
          >
            Mở Bảng kiểm tra minh chứng tại Báo cáo
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-6 text-xs">
          {RUBRIC_SUMMARY.map((item) => (
            <div key={item.title} className="vigil-card-elevated p-3 flex flex-col justify-between gap-2">
              <span className="font-mono-tabular text-sm font-extrabold text-[#BD1933] dark:text-rose-300">
                {item.weight}
              </span>
              <span className="font-semibold leading-snug">{item.title}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
