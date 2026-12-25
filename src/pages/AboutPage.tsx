import React from 'react';
import { ArrowRight, Shield } from 'lucide-react';
import { useVigil } from '../store/VigilContext';
import { Disclosure } from '../components/common/Disclosure';

const COURSE_FACTS = [
  ['Trường', 'Đại học Bách khoa Hà Nội (HUST)'],
  ['Học phần', 'ED3280 – Tâm lý học ứng dụng'],
  ['Nhóm', 'Nhóm 07'],
  ['Giảng viên', 'Phạm Mạnh Hà'],
  ['Bối cảnh', 'Phòng điều khiển, giám sát ca đêm'],
] as const;

const PRINCIPLES = [
  ['Không ép thức', 'Không rung, không nhấp nháy. Mệt thì bàn giao và nghỉ.'],
  ['Không báo an toàn giả', 'Thiếu dữ liệu thì hiện GRAY, không hiện GREEN.'],
  ['Bàn giao có người nhận', 'Đồng nghiệp xác nhận đủ 4 mục mới hoàn tất.'],
  ['Riêng tư và trung thực', 'Không lưu hình. DEMO tách khỏi dữ liệu thật.'],
] as const;

export const AboutPage: React.FC = () => {
  const { setActivePage } = useVigil();
  return (
    <div className="space-y-5">
      <section className="vigil-card grid grid-cols-1 gap-8 p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#BD1933] text-white">
              <Shield className="h-7 w-7" aria-hidden="true" />
            </div>
            <div>
              <h2 className="vigil-display text-2xl font-semibold leading-tight">VIGIL</h2>
              <p className="text-sm text-[var(--vigil-text-muted)]">Detect Early. Rest on Time. Stay Safe.</p>
            </div>
          </div>
          <blockquote className="vigil-display mt-6 max-w-[26ch] text-3xl font-semibold leading-tight sm:text-4xl">
            Không giúp bạn thức lâu hơn. Giúp bạn biết lúc nào cần nghỉ.
          </blockquote>
          <button
            type="button"
            onClick={() => setActivePage('reports')}
            className="vigil-btn-primary mt-6 inline-flex h-11 items-center gap-2 rounded-lg px-4 text-sm font-semibold"
          >
            Xem báo cáo và tiêu chí
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <dl className="divide-y divide-[var(--vigil-border-subtle)] self-center text-sm">
          {COURSE_FACTS.map(([k, v]) => (
            <div key={k} className="py-2.5">
              <dt className="text-xs text-[var(--vigil-text-muted)]">{k}</dt>
              <dd className="font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="about-principles" className="vigil-card p-5 sm:p-6">
        <h2 id="about-principles" className="text-base font-bold">4 nguyên tắc bắt buộc</h2>
        <ul className="mt-4 grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2 xl:grid-cols-4">
          {PRINCIPLES.map(([title, text]) => (
            <li key={title}>
              <h3 className="text-sm font-bold">{title}</h3>
              <p className="mt-1 text-sm text-[var(--vigil-text-muted)]">{text}</p>
            </li>
          ))}
        </ul>
        <p className="mt-5 text-sm text-[var(--vigil-text-muted)]">
          Bản mẫu học thuật, chưa kiểm định an toàn công nghiệp.
        </p>
      </section>

      <Disclosure title="Mục tiêu nghiên cứu">
        <ul className="max-w-[70ch] list-disc space-y-2 pl-4 text-sm">
          <li>Nhìn lại việc chống ngủ gật ca đêm, lấy con người làm trung tâm.</li>
          <li>Dùng SCAMPER và TRIZ để chuyển từ vòng rung đánh thức sang phòng ngừa và nghỉ sớm.</li>
          <li>Làm bản mẫu chạy trên máy để minh họa cảnh báo, bàn giao và thử nghiệm Think Aloud.</li>
        </ul>
      </Disclosure>

      <Disclosure title="Hướng phát triển">
        <ul className="max-w-[70ch] list-disc space-y-2 pl-4 text-sm">
          <li>Thử nghiệm theo quy trình đạo đức, với nhiều người và nhiều điều kiện sáng.</li>
          <li>Kiểm định ngưỡng EAR, MAR, PERCLOS cho từng người; thử camera hồng ngoại.</li>
          <li>Gắn với điều phối ca trực thật, sau khi được kiểm định độc lập.</li>
        </ul>
      </Disclosure>

      <Disclosure title="Khai báo sử dụng AI">
        <p className="max-w-[70ch] text-sm">
          Công cụ AI hỗ trợ viết giao diện, kiểm thử và tài liệu kỹ thuật. Ứng dụng không tự tạo ý
          tưởng, không tự chấm điểm và không bịa số liệu thử nghiệm. Phần đó do 8 thành viên Nhóm 07
          tự thực hiện và ghi nhận.
        </p>
      </Disclosure>
    </div>
  );
};
