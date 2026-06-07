import React from 'react';
import { X } from 'lucide-react';

interface GlossaryModalProps {
  onClose: () => void;
}

export const GlossaryModal: React.FC<GlossaryModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 font-sans">
      <div className="bg-[#1e1e1e] border border-[#333] rounded-xl shadow-2xl w-[600px] max-w-full overflow-hidden flex flex-col max-h-[80vh]">
        <div className="flex justify-between items-center p-4 border-b border-[#333] bg-[#252526]">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            📚 คู่มือและสารบัญ (Manual & Glossary)
          </h2>
          <button onClick={onClose} className="p-1 hover:bg-[#333] rounded text-gray-400 hover:text-white transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6 text-sm">
          {/* Tools & UI */}
          <section>
            <h3 className="text-lg font-bold text-amber-400 mb-2 border-b border-[#333] pb-1">เครื่องมือในโปรแกรม (Toolbar Tools)</h3>
            <ul className="space-y-3 text-gray-300">
              <li><strong className="text-white w-24 inline-block">Select</strong> : <strong>เครื่องมือเลือกวัตถุ</strong> - ใช้คลิกเพื่อดูรายละเอียดผลการคำนวณของ คาน เสา หรือพื้น บริเวณด้านล่างจอ</li>
              <li><strong className="text-white w-24 inline-block">Slab</strong> : <strong>เครื่องมือวาดพื้น</strong> - คลิกตามจุดมุมต่างๆ เพื่อสร้างแผ่นพื้น และคลิกจุดเริ่มต้นซ้ำเพื่อจบการวาด</li>
              <li><strong className="text-white w-24 inline-block">Beam</strong> : <strong>เครื่องมือวาดคาน</strong> - คลิกลากจากจุดหนึ่งไปยังอีกจุดหนึ่งเพื่อสร้างเส้นคาน</li>
              <li><strong className="text-white w-24 inline-block">Column</strong> : <strong>เครื่องมือวางเสา</strong> - คลิกที่จุดใดๆ บนหน้าจอเพื่อวางเสา (เชื่อมต่อระหว่างชั้นอัตโนมัติ)</li>
              <li><strong className="text-white w-24 inline-block">Trib Area</strong> : <strong>แสดงเส้นแบ่งน้ำหนัก (Tributary Area)</strong> - เปิด/ปิด การแสดงผลเส้นทแยงมุมที่แบ่งแผ่นพื้นเป็นรูปสามเหลี่ยมหรือสี่เหลี่ยมคางหมู (คานหมู) เพื่อกระจายน้ำหนักลงคาน</li>
              <li><strong className="text-white w-24 inline-block">Traffic Lights</strong> : <strong>สีแสดงผลลัพธ์ (Utilization Color)</strong> - ตรวจสอบความปลอดภัยของคานด้วยสี <span className="text-green-400 font-bold">เขียว</span> (ปลอดภัย), <span className="text-yellow-400 font-bold">เหลือง</span> (เตือน), และ <span className="text-red-400 font-bold">แดง</span> (ไม่ผ่าน)</li>
              <li><strong className="text-white w-24 inline-block">Auto Size</strong> : <strong>ปรับขนาดอัตโนมัติ</strong> - ให้โปรแกรมคำนวณและอัปเดตขนาดคาน (กว้าง x ลึก) ให้ผ่านเกณฑ์ความปลอดภัยโดยอัตโนมัติ</li>
              <li><strong className="text-white w-24 inline-block">Delete</strong> : <strong>ลบวัตถุ</strong> - คลิกวัตถุที่เลือกไว้เพื่อลบออกจากโมเดล หรือกดปุ่ม Backspace/Delete บนคีย์บอร์ด</li>
            </ul>
          </section>

          {/* Phase 5 Features */}
          <section>
            <h3 className="text-lg font-bold text-amber-400 mb-2 border-b border-[#333] pb-1">คู่มือการใช้งาน Phase 5 (Phase 5 Tools)</h3>
            <ul className="space-y-3 text-gray-300">
              <li><strong className="text-white inline-block">User Rebar Input (Beam)</strong> : กำหนดจำนวนและขนาดเหล็กเสริมคานแบบหลายเลเยอร์ (Top/Bot) และเหล็กปลอกได้ใน Properties Panel ระบบจะแสดงผลตรวจสอบ UR ทันที</li>
              <li><strong className="text-white inline-block">Column Rebar Input</strong> : กำหนดจำนวนและขนาดเหล็กเสริมเสาใน Properties Panel ระบบจะวาด P-M Curve และตรวจสอบว่าโมเมนต์และแรงตามแนวแกนอยู่ภายใน Curve หรือไม่</li>
              <li><strong className="text-white inline-block">Slab Type Selection</strong> : เลือกประเภทแผ่นพื้น (2-Way CIP, 1-Way CIP, 1-Way Precast) และระบุเหล็กเสริม (TopX, BotX) ใน Properties Panel</li>
              <li><strong className="text-white inline-block">Footing Design</strong> : เลือกเครื่องมือ Footing และคลิกที่เสาเพื่อสร้างฐานราก พร้อมระบุขนาด ความหนา และเหล็กเสริมใน Properties Panel</li>
            </ul>
          </section>

          {/* Material & Properties */}
          <section>
            <h3 className="text-lg font-bold text-emerald-400 mb-2 border-b border-[#333] pb-1">คุณสมบัติวัสดุและหน้าตัด (Material & Section Properties)</h3>
            <ul className="space-y-3 text-gray-300">
              <li><strong className="text-white w-16 inline-block">f'<sub>c</sub></strong> : <strong>กำลังอัดประลัยของคอนกรีต (Compressive Strength)</strong> - ความแข็งแรงของคอนกรีตที่อายุ 28 วัน (ksc หรือ MPa)</li>
              <li><strong className="text-white w-16 inline-block">f<sub>y</sub></strong> : <strong>กำลังครากของเหล็กเสริม (Yield Strength)</strong> - จุดที่เหล็กเริ่มยืดตัวถาวร เช่น SD40 มีค่า f<sub>y</sub> = 4,000 ksc</li>
              <li><strong className="text-white w-16 inline-block">E<sub>c</sub></strong> : <strong>โมดูลัสยืดหยุ่นของคอนกรีต (Modulus of Elasticity)</strong> - ค่าความแข็งเกร็งของคอนกรีต ใช้คำนวณการแอ่นตัว</li>
              <li><strong className="text-white w-16 inline-block">I<sub>g</sub></strong> : <strong>โมเมนต์ความเฉื่อยรวม (Gross Moment of Inertia)</strong> - ค่าความต้านทานการดัดของหน้าตัดเต็มรูป (ยังไม่ร้าว) = bh³/12</li>
              <li><strong className="text-white w-16 inline-block">I<sub>e</sub></strong> : <strong>โมเมนต์ความเฉื่อยประสิทธิผล (Effective Moment of Inertia)</strong> - ความต้านทานการดัดเฉลี่ยของคานที่นำรอยแตกร้าวมาคิดแล้ว</li>
              <li><strong className="text-white w-16 inline-block">DL</strong> : <strong>น้ำหนักบรรทุกคงที่ (Dead Load)</strong> - น้ำหนักของตัวโครงสร้างเอง และวัสดุที่ติดถาวร</li>
              <li><strong className="text-white w-16 inline-block">LL</strong> : <strong>น้ำหนักบรรทุกจร (Live Load)</strong> - น้ำหนักคน สัมภาระ เฟอร์นิเจอร์ หรือสิ่งที่เคลื่อนย้ายได้</li>
            </ul>
          </section>

          {/* Beams */}
          <section>
            <h3 className="text-lg font-bold text-blue-400 mb-2 border-b border-[#333] pb-1">คาน (Beams)</h3>
            <ul className="space-y-3 text-gray-300">
              <li><strong className="text-white w-16 inline-block">V<sub>u</sub></strong> : <strong>แรงเฉือนประลัย (Ultimate Shear Force)</strong> - แรงเฉือนสูงสุดที่เกิดขึ้นในคาน นำไปใช้ออกแบบเหล็กปลอก (Stirrups)</li>
              <li><strong className="text-white w-16 inline-block">+M<sub>u</sub></strong> : <strong>โมเมนต์ดัดบวกประลัย (Positive Ultimate Moment)</strong> - โมเมนต์ที่ทำให้คานแอ่นตัวลงด้านล่าง นำไปใช้ออกแบบเหล็กเสริมล่าง (Bottom Steel)</li>
              <li><strong className="text-white w-16 inline-block">-M<sub>u</sub></strong> : <strong>โมเมนต์ดัดลบประลัย (Negative Ultimate Moment)</strong> - โมเมนต์ที่ทำให้คานโก่งตัวขึ้น (มักเกิดที่จุดรองรับ) นำไปใช้ออกแบบเหล็กเสริมบน (Top Steel)</li>
              <li><strong className="text-white w-16 inline-block">T<sub>u</sub></strong> : <strong>แรงบิดประลัย (Ultimate Torsional Moment)</strong> - แรงบิดสูงสุดในคานที่เกิดจากความเยื้องศูนย์ หรือการรับน้ำหนักจากคานยื่น (Compatibility Torsion) นำไปใช้ออกแบบเหล็กปลอกปิดและเหล็กแกน</li>
              <li><strong className="text-white w-16 inline-block">w<sub>u</sub></strong> : <strong>น้ำหนักบรรทุกแผ่ประลัย (Factored Uniform Load)</strong> - น้ำหนักบรรทุกสม่ำเสมอที่คูณด้วย Load Factor แล้ว (เช่น 1.2DL + 1.6LL)</li>
              <li><strong className="text-white w-16 inline-block">As<sub>top</sub></strong> : <strong>ปริมาณเหล็กเสริมบน (Top Reinforcement Area)</strong> - พื้นที่หน้าตัดเหล็กเสริมที่ต้องการบริเวณด้านบนของคาน (เพื่อรับโมเมนต์ลบ) หน่วยเป็นตารางเซนติเมตร (cm²)</li>
              <li><strong className="text-white w-16 inline-block">As<sub>bot</sub></strong> : <strong>ปริมาณเหล็กเสริมล่าง (Bottom Reinforcement Area)</strong> - พื้นที่หน้าตัดเหล็กเสริมที่ต้องการบริเวณด้านล่างของคาน (เพื่อรับโมเมนต์บวก) หน่วยเป็นตารางเซนติเมตร (cm²)</li>
              <li><strong className="text-white w-16 inline-block">c</strong> : <strong>ระยะแกนสะเทิน (Neutral Axis Depth)</strong> - ระยะจากผิวคอนกรีตรับแรงอัดถึงแกนสะเทิน</li>
              <li><strong className="text-white w-16 inline-block">a</strong> : <strong>ความลึกบล็อกแรงอัด (Whitney Stress Block Depth)</strong> - ความลึกของหน่วยแรงอัดเทียบเท่า (a = β₁c)</li>
              <li><strong className="text-white w-16 inline-block">ρ</strong> : <strong>อัตราส่วนเหล็กเสริม (Reinforcement Ratio)</strong> - สัดส่วนของพื้นที่เหล็กเสริมต่อพื้นที่หน้าตัดประสิทธิผล (As / bd)</li>
              <li><strong className="text-white w-16 inline-block">ε<sub>t</sub></strong> : <strong>ความเครียดดึงสุทธิ (Net Tensile Strain)</strong> - ความเครียดในเหล็กเสริมรับแรงดึงที่ไกลที่สุด ใช้กำหนดพฤติกรรมการวิบัติและค่า φ</li>
              <li><strong className="text-white w-16 inline-block">φ</strong> : <strong>ตัวคูณลดกำลัง (Strength Reduction Factor)</strong> - ค่าเผื่อความปลอดภัยที่ลดกำลังระบุลง (0.90 สำหรับดัด, 0.75 สำหรับเฉือน)</li>
              <li><strong className="text-white w-16 inline-block">V<sub>c</sub></strong> : <strong>กำลังรับแรงเฉือนของคอนกรีต (Concrete Shear Strength)</strong> - ความสามารถในการรับแรงเฉือนของหน้าตัดคอนกรีตล้วน</li>
              <li><strong className="text-white w-16 inline-block">V<sub>s</sub></strong> : <strong>กำลังรับแรงเฉือนของเหล็กปลอก (Steel Shear Strength)</strong> - แรงเฉือนที่ต้องใช้เหล็กปลอกมารับเพิ่มเมื่อ V<sub>u</sub> &gt; φV<sub>c</sub></li>
              <li><strong className="text-white w-16 inline-block">A<sub>t</sub>/s</strong> : <strong>เหล็กปลอกรับแรงบิด (Torsional Stirrup Area per Spacing)</strong> - พื้นที่หน้าตัดเหล็กปลอกปิดหนึ่งขาต่อระยะเรียงที่ต้องการสำหรับรับแรงบิด</li>
              <li><strong className="text-white w-16 inline-block">A<sub>l</sub></strong> : <strong>เหล็กแกนรับแรงบิด (Longitudinal Torsional Reinforcement)</strong> - พื้นที่หน้าตัดเหล็กเสริมตามยาวพิเศษที่ต้องใส่เพิ่มรอบปริมณฑลหน้าตัดคานเพื่อรับแรงบิด (กระจายไปที่เหล็กบนและล่าง)</li>
              <li><strong className="text-white w-16 inline-block">β<sub>1</sub></strong> : <strong>ตัวคูณความลึกบล็อกแรงอัด (Stress Block Depth Factor)</strong> - อัตราส่วนความลึกของบล็อกหน่วยแรงอัดเทียบกับระยะแกนสะเทิน (a/c)</li>
              <li><strong className="text-white w-16 inline-block">λ<sub>s</sub></strong> : <strong>ตัวคูณผลของขนาด (Size Effect Factor)</strong> - ค่าปรับลดกำลังรับแรงเฉือนของคอนกรีตเมื่อหน้าตัดมีความลึก (d) เพิ่มขึ้น (ตาม ACI 318-19)</li>
              <li><strong className="text-white w-16 inline-block">A<sub>cp</sub> / p<sub>cp</sub></strong> : <strong>พื้นที่และเส้นรอบรูป (Area and Perimeter)</strong> - พื้นที่หน้าตัด (Acp) และเส้นรอบรูป (pcp) ภายนอกของหน้าตัดคอนกรีต ใช้สำหรับเช็คแรงบิดขั้นต่ำ</li>
              <li><strong className="text-white w-16 inline-block">A<sub>oh</sub> / A<sub>o</sub></strong> : <strong>พื้นที่ภายในเหล็กปลอกปิด (Area enclosed by stirrups)</strong> - พื้นที่หน้าตัดวัดถึงกึ่งกลางเหล็กปลอกปิด (Aoh) และพื้นที่การไหลของแรงเฉือน (Ao)</li>
              <li><strong className="text-white w-16 inline-block">Δ<sub>max</sub></strong> : <strong>ระยะแอ่นตัวสูงสุด (Maximum Deflection)</strong> - ระยะโก่งตัวมากที่สุดของคานภายใต้น้ำหนัก Service Load (พิจารณาหน้าตัดร้าวแล้ว) หน่วยเป็นมิลลิเมตร (mm)</li>
              <li><strong className="text-white w-16 inline-block">d</strong> : <strong>ความลึกประสิทธิผล (Effective Depth)</strong> - ระยะจากผิวคอนกรีตรับแรงอัดถึงจุดศูนย์ถ่วงของเหล็กเสริมรับแรงดึง</li>
              <li><strong className="text-white w-16 inline-block">d_eff</strong> : <strong>ความลึกประสิทธิผลจริง (Actual Effective Depth)</strong> - ระยะ d ที่คำนวณจาก Cover และขนาดเหล็กเสริมจริงๆ ตามที่ผู้ใช้กำหนด (รวมหลายเลเยอร์)</li>
              <li><strong className="text-white w-16 inline-block">db</strong> : <strong>เส้นผ่านศูนย์กลางเหล็ก (Bar Diameter)</strong> - ขนาดเส้นผ่านศูนย์กลางของเหล็กเสริม (มม.)</li>
              <li><strong className="text-white w-16 inline-block">Cover</strong> : <strong>ระยะหุ้มคอนกรีต (Concrete Covering)</strong> - ระยะจากผิวคอนกรีตถึงผิวนอกสุดของเหล็กปลอก (ซม.)</li>
              <li><strong className="text-white w-16 inline-block">φMn</strong> : <strong>กำลังรับโมเมนต์ดัดออกแบบ (Design Moment Capacity)</strong> - กำลังต้านทานโมเมนต์ดัดที่คำนวณจากเหล็กเสริมจริงคูณด้วยตัวคูณลดกำลัง φ</li>
              <li><strong className="text-white w-16 inline-block">UR</strong> : <strong>อัตราส่วนการใช้งาน (Utilization Ratio)</strong> - อัตราส่วนระหว่างแรงที่เกิดขึ้นต่อกำลังต้านทาน (เช่น Mu/φMn) ค่า &gt; 1 หมายถึงไม่ปลอดภัย (NG)</li>
            </ul>
          </section>

          {/* Slabs */}
          <section>
            <h3 className="text-lg font-bold text-blue-400 mb-2 border-b border-[#333] pb-1">พื้น (Slabs)</h3>
            <ul className="space-y-3 text-gray-300">
              <li><strong className="text-white w-12 inline-block">M<sub>ux</sub></strong> : <strong>โมเมนต์ประลัยในแนวแกน X (Ultimate Moment in X-Direction)</strong> - โมเมนต์ดัดสำหรับออกแบบเหล็กเสริมในทิศทางขนานกับแกน X</li>
              <li><strong className="text-white w-12 inline-block">M<sub>uy</sub></strong> : <strong>โมเมนต์ประลัยในแนวแกน Y (Ultimate Moment in Y-Direction)</strong> - โมเมนต์ดัดสำหรับออกแบบเหล็กเสริมในทิศทางขนานกับแกน Y</li>
              <li><strong className="text-white w-12 inline-block">M<sub>xy</sub></strong> : <strong>โมเมนต์บิดในแผ่นพื้น (Twisting Moment)</strong> - โมเมนต์บิดบริเวณมุมแผ่นพื้น (เฉพาะพื้น 2 ทาง) นำไปใช้ออกแบบเหล็กเสริมพิเศษกันมุมยกตัว (Corner Reinforcement)</li>
              <li><strong className="text-white w-12 inline-block">DDM</strong> : <strong>Direct Design Method</strong> - วิธีการคำนวณออกแบบแผ่นพื้นตามมาตรฐาน ACI โดยพิจารณาแถบเสาและแถบกลาง</li>
              <li><strong className="text-white w-12 inline-block">Col. Strip</strong> : <strong>แถบเสา (Column Strip)</strong> - แถบความกว้างของพื้นบริเวณแนวเสา ซึ่งรับโมเมนต์หลัก</li>
              <li><strong className="text-white w-12 inline-block">Mid Strip</strong> : <strong>แถบกลาง (Middle Strip)</strong> - แถบความกว้างของพื้นบริเวณกึ่งกลางช่วงเสา</li>
            </ul>
          </section>

          {/* Columns */}
          <section>
            <h3 className="text-lg font-bold text-blue-400 mb-2 border-b border-[#333] pb-1">เสา (Columns)</h3>
            <ul className="space-y-3 text-gray-300">
              <li><strong className="text-white w-12 inline-block">P<sub>u</sub></strong> : <strong>แรงตามแนวแกนประลัย (Ultimate Axial Load)</strong> - น้ำหนักกดทับลงบนเสาสูงสุดที่ผ่านการคูณ Load Factor แล้ว</li>
              <li><strong className="text-white w-12 inline-block">M<sub>ux</sub></strong> : <strong>โมเมนต์ดัดรอบแกน X (Ultimate Moment about X-axis)</strong> - โมเมนต์ที่เกิดจากการถ่ายแรงจากคานในแกน Y ทำให้เสาดัดตัวรอบแกน X</li>
              <li><strong className="text-white w-12 inline-block">M<sub>uy</sub></strong> : <strong>โมเมนต์ดัดรอบแกน Y (Ultimate Moment about Y-axis)</strong> - โมเมนต์ที่เกิดจากการถ่ายแรงจากคานในแกน X ทำให้เสาดัดตัวรอบแกน Y</li>
              <li><strong className="text-white w-12 inline-block">K</strong> : <strong>ตัวคูณความยาวประสิทธิผล (Effective Length Factor)</strong> - ค่าสัมประสิทธิ์อิงตามสภาพการยึดรั้งปลายเสา (เช่น K=1 สำหรับ Pinned-Pinned)</li>
              <li><strong className="text-white w-12 inline-block">P-M Curve</strong> : <strong>แผนภาพปฏิสัมพันธ์ (Interaction Diagram)</strong> - กราฟแสดงความสัมพันธ์ระหว่างกำลังรับแรงตามแนวแกน (P) และโมเมนต์ดัด (M) หากจุด (M, P) อยู่ในกราฟถือว่าปลอดภัย</li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
};
