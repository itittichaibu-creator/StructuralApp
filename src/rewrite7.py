import re

with open('components/BeamHUD.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

old_vars = '''  const w_u = takedown.beamEquivalentLoads[beam.id] || 0;
  const Tmax = continuousMoments[beam.id]?.Tmax || 0;
  const pointLoads = takedown.beamPointLoads[beam.id] || [];
  const M_A = continuousMoments[beam.id]?.Ma || 0;
  const M_B = continuousMoments[beam.id]?.Mb || 0;
  const length = dist(n1, n2) / 50;

  const localN1 = { x: 0, y: 0 };
  const localN2 = { x: length * 50, y: 0 }; 
  const localDiagrams = calculateBeamDiagrams(localN1, localN2, w_u, pointLoads, 1, M_A, M_B, beam, fcPrime, fy, fyStirrup);'''

new_vars = '''  const w_dl = takedown.beamEquivalentLoads[beam.id]?.dl || 0;
  const w_ll = takedown.beamEquivalentLoads[beam.id]?.ll || 0;
  const pointLoads = takedown.beamPointLoads[beam.id] || [];
  const M_A_dl = continuousMoments[beam.id]?.dl?.Ma || 0;
  const M_B_dl = continuousMoments[beam.id]?.dl?.Mb || 0;
  const M_A_ll = continuousMoments[beam.id]?.ll?.Ma || 0;
  const M_B_ll = continuousMoments[beam.id]?.ll?.Mb || 0;
  
  // Design values
  const Tmax_dl = continuousMoments[beam.id]?.dl?.Tmax || 0;
  const Tmax_ll = continuousMoments[beam.id]?.ll?.Tmax || 0;
  const Tmax = (1.2 * Tmax_dl) + (1.6 * Tmax_ll); // Simple conservative envelope for UI
  
  const length = dist(n1, n2) / 50;

  const localN1 = { x: 0, y: 0 };
  const localN2 = { x: length * 50, y: 0 }; 
  const localDiagrams = calculateBeamDiagrams(localN1, localN2, w_dl, w_ll, pointLoads, 1, M_A_dl, M_B_dl, M_A_ll, M_B_ll, beam);'''

content = content.replace(old_vars, new_vars)

old_text = '''          {w_u > 0 && <text x={length * 25} y={-10} fill="#6366f1" fontSize={11} textAnchor="middle">w_u = {w_u.toFixed(0)} kg/m</text>}'''
new_text = '''          {(w_dl > 0 || w_ll > 0) && <text x={length * 25} y={-10} fill="#6366f1" fontSize={11} textAnchor="middle">w_d={w_dl.toFixed(0)} w_l={w_ll.toFixed(0)}</text>}'''
content = content.replace(old_text, new_text)

old_title = '''            <div className="font-bold text-gray-800 border-b pb-1">Beam {beam.id} HUD</div>'''
new_title = '''            <div className="font-bold text-gray-800 border-b pb-1">Beam {beam.id} Envelope</div>'''
content = content.replace(old_title, new_title)

old_stats = '''            <div className="flex justify-between"><span>Vu:</span><span className="font-semibold text-red-600">{maxShear.toFixed(0)} kg</span></div>
            <div className="flex justify-between"><span>+Mu:</span><span className="font-semibold text-blue-600">{(localDiagrams as any).maxPosMoment?.toFixed(0) || 0} kg?m</span></div>
            <div className="flex justify-between"><span>-Mu:</span><span className="font-semibold text-blue-600">{(localDiagrams as any).maxNegMoment?.toFixed(0) || 0} kg?m</span></div>
            <div className="flex justify-between"><span>Tu:</span><span className="font-semibold text-orange-600">{Tmax.toFixed(0)} kg?m</span></div>
            <div className="border-t my-1"></div>
            <div className="flex justify-between"><span>As_top:</span><span className="font-semibold">{As_top.toFixed(2)} cm?</span></div>
            <div className="flex justify-between"><span>As_bot:</span><span className="font-semibold">{As_bot.toFixed(2)} cm?</span></div>
            <div className="flex justify-between"><span>Stirrups:</span><span className="font-semibold">{Av_s > 0 ? Av/s  : 'Min Stirrup'}</span></div>
            {s_max > 0 && <div className="flex justify-between"><span>s_max:</span><span className="font-semibold text-gray-500">{s_max.toFixed(0)} cm</span></div>}
            <div className="border-t my-1"></div>
            <div className="flex justify-between"><span>?_max:</span><span className="font-semibold text-green-600">{maxDeflection.toFixed(2)} mm</span></div>'''
new_stats = '''            <div className="flex justify-between"><span>Env Vu:</span><span className="font-semibold text-red-600">{maxShear.toFixed(0)} kg</span></div>
            <div className="flex justify-between"><span>Env +Mu:</span><span className="font-semibold text-blue-600">{(localDiagrams as any).maxPosMoment?.toFixed(0) || 0} kg?m</span></div>
            <div className="flex justify-between"><span>Env -Mu:</span><span className="font-semibold text-blue-600">{(localDiagrams as any).maxNegMoment?.toFixed(0) || 0} kg?m</span></div>
            <div className="flex justify-between"><span>Env Tu:</span><span className="font-semibold text-orange-600">{Tmax.toFixed(0)} kg?m</span></div>
            <div className="border-t my-1"></div>
            <div className="flex justify-between text-xs"><span>As_top:</span><span className="font-semibold">{As_top.toFixed(2)} cm?</span></div>
            <div className="flex justify-between text-xs"><span>As_bot:</span><span className="font-semibold">{As_bot.toFixed(2)} cm?</span></div>
            <div className="flex justify-between text-xs"><span>Stirrups:</span><span className="font-semibold">{Av_s > 0 ? Av/s  : 'Min Stirrup'}</span></div>
            {s_max > 0 && <div className="flex justify-between text-xs"><span>s_max:</span><span className="font-semibold text-gray-500">{s_max.toFixed(0)} cm</span></div>}
            <div className="border-t my-1"></div>
            <div className="flex justify-between text-xs"><span>Serv ?_max:</span><span className="font-semibold text-green-600">{maxDeflection.toFixed(2)} mm</span></div>'''
content = content.replace(old_stats, new_stats)

with open('components/BeamHUD.tsx', 'w', encoding='utf-8') as f:
    f.write(content)
print("Rewrite BeamHUD done.")
