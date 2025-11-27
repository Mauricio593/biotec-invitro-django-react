import React, { useState, useEffect, useRef } from "react";
import api from "../api/axiosConfig";
import { useParams } from "react-router-dom";
import "../assets/styles/dashboard.css";

import Chart from "chart.js/auto";
import jStat from "jstat";
import ExcelJS from "exceljs";
import { saveAs } from "file-saver";

/**
 * VariableForm.jsx - versión completa con:
 * - Mantiene CRUD y UI original intactos
 * - Añade sección final (Opción A) con:
 *   - Generar gráfico (línea por tratamiento: promedio por repetición)
 *   - Gráfico comparativo por tratamiento (medias + error) => ANOVA visual
 *   - ANOVA (F, p) y Tukey HSD (aprox) calculados en frontend
 *   - Tabla Tukey y visual agrupada (letras)
 *   - Exportar a Excel (3 hojas) e incrustar PNGs de los gráficos
 *
 * Dependencias: chart.js, jstat, exceljs, file-saver
 */

export default function VariableForm() {
  const { variableId } = useParams();

  // ---------- estados originales ----------
  const [variable, setVariable] = useState(null);
  const [plantas, setPlantas] = useState([]);
  const [tratamientos, setTratamientos] = useState([]);
  const [valores, setValores] = useState([]);
  const [rows, setRows] = useState([]);
  const [mensaje, setMensaje] = useState("");

  // ---------- estados nuevos (sección A) ----------
  const [showChart, setShowChart] = useState(false);
  const [tukeyResults, setTukeyResults] = useState([]);
  const [anovaResult, setAnovaResult] = useState(null);
  const [groupLetters, setGroupLetters] = useState([]); // [{ treatment, letter }]
  const mainChartRef = useRef(null); // line chart (promedios por repetición)
  const compChartRef = useRef(null); // comparison bar chart (means + error)
  const mainChartInst = useRef(null);
  const compChartInst = useRef(null);

  useEffect(() => {
    loadAllInternal();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variableId]);

  const loadAllInternal = async () => {
    try {
      const [vRes, pRes, tRes, valRes] = await Promise.all([
        api.get(`/variables/${variableId}/`),
        api.get("/plantas/"),
        api.get("/tratamientos/"),
        api.get("/valores/"),
      ]);

      setVariable(vRes.data);
      setPlantas(pRes.data || []);

      const tFilt = (tRes.data || []).filter(
        (t) => Number(t.variable) === Number(variableId)
      );
      setTratamientos(tFilt);

      const valFilt = (valRes.data || []).filter((v) =>
        tFilt.some((t) => t.id === v.tratamiento)
      );
      setValores(valFilt);

      // reconstruir filas (igual que antes)
      const built = (valFilt || []).map((v) => {
        const trat = tFilt.find((t) => t.id === v.tratamiento) || null;
        return {
          id: v.id,
          tratamientoId: v.tratamiento,
          tratamientoNombre: trat ? trat.nombre : "",
          plantaId: v.planta,
          repeticion: v.repeticion,
          valor: v.valor,
          fecha: v.fecha,
          editing: false,
        };
      });

      setRows(built);
      setMensaje("");
    } catch (err) {
      console.error("Error cargando datos:", err);
      setMensaje("Error cargando datos.");
    }
  };

  // ----------------------------
  // Funciones CRUD (no modificadas)
  // ----------------------------
  const addRow = () => {
    setRows((prev) => [
      ...prev,
      {
        id: null,
        tratamientoId: "",
        tratamientoNombre: "",
        plantaId: "",
        repeticion: "",
        valor: "",
        editing: true,
      },
    ]);
  };

  const setRowField = (index, field, value) => {
    setRows((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const saveRow = async (index) => {
    const row = rows[index];

    if (!row.tratamientoId && (!row.tratamientoNombre || row.tratamientoNombre.trim() === "")) {
      setMensaje("Debes elegir o escribir el nombre del tratamiento.");
      return;
    }
    if (!row.plantaId) {
      setMensaje("Selecciona la planta.");
      return;
    }
    if (row.repeticion === "" || row.valor === "") {
      setMensaje("Repetición y valor son obligatorios.");
      return;
    }

    try {
      setMensaje("Guardando...");
      let tratamientoId = row.tratamientoId;

      if (!tratamientoId) {
        const postT = await api.post("/tratamientos/", {
          nombre: row.tratamientoNombre,
          planta: Number(row.plantaId),
          variable: Number(variableId),
        });
        tratamientoId = postT.data.id;
        setTratamientos((prev) => [...prev, postT.data]);
      }

      const payload = {
        tratamiento: Number(tratamientoId),
        planta: Number(row.plantaId),
        repeticion: Number(row.repeticion),
        valor: Number(row.valor),
      };

      if (row.id) {
        await api.put(`/valores/${row.id}/`, payload);
        setMensaje("Registro actualizado.");
      } else {
        await api.post("/valores/", payload);
        setMensaje("Registro creado.");
      }

      await loadAllInternal();
    } catch (err) {
      console.error("Error guardando fila:", err.response || err);
      setMensaje("Error al guardar (revisa la consola).");
    }
  };

  const deleteRow = async (index) => {
    const row = rows[index];
    if (!row?.id) {
      setRows((prev) => prev.filter((_, i) => i !== index));
      setMensaje("Fila descartada.");
      return;
    }

    if (!window.confirm("¿Seguro que deseas eliminar esta repetición?")) return;

    try {
      await api.delete(`/valores/${row.id}/`);
      setMensaje("Repetición eliminada.");
      await loadAllInternal();
    } catch (err) {
      console.error("Error eliminando valor:", err);
      setMensaje("Error al eliminar (revisa la consola).");
    }
  };

  const toggleEdit = (index, editing) => {
    setRows((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], editing };
      if (editing && copy[index].tratamientoId) {
        const t = tratamientos.find((tr) => tr.id === copy[index].tratamientoId);
        if (t) copy[index].tratamientoNombre = t.nombre;
      }
      return copy;
    });
  };

  const treatmentOptions = [{ id: "", nombre: "-- Nuevo tratamiento --" }, ...tratamientos];

  // ============================
  //  CÁLCULOS ESTADÍSTICOS (FRONTEND)
  //  - Promedios por repetición por tratamiento (para gráfico principal)
  //  - Promedios por planta por tratamiento (plantMeans)
  //  - Resumen por tratamiento (mean, sd, n)
  //  - ANOVA (F, p)
  //  - Tukey HSD (aprox)
  // ============================

  // 1) Promedios por repetición por tratamiento (treatments x R)
  const computeTreatmentRepMeans = () => {
    // map[tratamientoId][rep] = [values]
    const map = {};
    let maxRep = 0;
    rows.forEach((r) => {
      const t = r.tratamientoId;
      const rep = Number(r.repeticion);
      if (!map[t]) map[t] = {};
      if (!map[t][rep]) map[t][rep] = [];
      map[t][rep].push(Number(r.valor));
      if (rep > maxRep) maxRep = rep;
    });

    const result = []; // [{ tratamientoId, nombre, repMeans: [mean1,mean2,...] }]
    for (const t of tratamientos) {
      const tId = t.id;
      const repMeans = [];
      for (let r = 1; r <= maxRep; r++) {
        const vals = (map[tId] && map[tId][r]) ? map[tId][r] : [];
        repMeans.push(vals.length ? jStat.mean(vals) : null);
      }
      result.push({ tratamientoId: tId, nombre: t.nombre, repMeans });
    }

    return { result, maxRep };
  };

  // 2) PlantMeans per treatment (media por planta, average of reps inside each plant)
  const computePlantMeansPerTreatment = () => {
    // map[treatmentId][plantaId] = [vals]
    const map = {};
    rows.forEach((r) => {
      const t = r.tratamientoId;
      const p = r.plantaId;
      if (!map[t]) map[t] = {};
      if (!map[t][p]) map[t][p] = [];
      map[t][p].push(Number(r.valor));
    });

    const plantMeansByTreatment = {}; // name -> [{plantaId, plantaNombre, mean}]
    for (const t of tratamientos) {
      const arr = [];
      const obj = map[t.id] || {};
      for (const pIdStr of Object.keys(obj)) {
        const vals = obj[pIdStr];
        arr.push({
          plantaId: Number(pIdStr),
          plantaNombre: (plantas.find((pp) => pp.id === Number(pIdStr)) || {}).nombre || `P${pIdStr}`,
          mean: vals.length ? jStat.mean(vals) : null,
          n: vals.length,
        });
      }
      plantMeansByTreatment[t.nombre] = arr;
    }

    return plantMeansByTreatment;
  };

  // 3) Summary by treatment: use plantMeans to compute mean and sd (one observation per planta)
  const computeTreatmentSummary = () => {
    const plantMeansObj = computePlantMeansPerTreatment();
    const summary = [];
    for (const tName of Object.keys(plantMeansObj)) {
      const arr = plantMeansObj[tName].map((p) => p.mean).filter((x) => x != null);
      const mean = arr.length ? jStat.mean(arr) : null;
      const sd = arr.length > 1 ? jStat.stdev(arr, true) : 0;
      summary.push({ nombre: tName, mean, sd, n: arr.length, plantMeans: arr });
    }
    return summary;
  };

  // ANOVA (one-way) using plantMeans per treatment
  const runAnovaOnPlantMeans = () => {
    const summary = computeTreatmentSummary().filter(s => s.n > 0);
    if (summary.length < 2) {
      setAnovaResult(null);
      return null;
    }
    const groups = summary.map(s => s.plantMeans);
    const all = groups.flat();
    const grandMean = jStat.mean(all);
    const k = groups.length;
    const ns = groups.map(g => g.length);
    const N = all.length;

    // SSB
    let SSB = 0;
    for (let i = 0; i < k; i++) {
      const m = jStat.mean(groups[i]);
      SSB += ns[i] * Math.pow(m - grandMean, 2);
    }

    // SSW
    let SSW = 0;
    for (let i = 0; i < k; i++) {
      const m = jStat.mean(groups[i]);
      for (const x of groups[i]) {
        SSW += Math.pow(x - m, 2);
      }
    }

    const dfBetween = k - 1;
    const dfWithin = N - k;
    const MSB = SSB / dfBetween;
    const MSW = SSW / dfWithin;
    const F = MSB / MSW;
    const pValue = 1 - jStat.centralF.cdf(F, dfBetween, dfWithin);

    const anovaObj = {
      SSB, SSW, MSB, MSW, dfBetween, dfWithin, F, pValue,
      conclusion: pValue < 0.05 ? "Hay diferencias significativas (p < 0.05)" : "No hay diferencias significativas (p ≥ 0.05)"
    };
    setAnovaResult(anovaObj);
    return anovaObj;
  };

  // Tukey HSD approx using plantMeans groups
  const runTukey = () => {
    const summary = computeTreatmentSummary().filter(s => s.n > 0);
    if (summary.length < 2) {
      setTukeyResults([]);
      setGroupLetters([]);
      return [];
    }

    const groups = summary.map(s => s.plantMeans);
    const names = summary.map(s => s.nombre);
    const all = groups.flat();
    const k = groups.length;
    const N = all.length;

    // compute means and ns
    const means = groups.map(g => jStat.mean(g));
    const ns = groups.map(g => g.length);

    // compute SSW (within)
    let SSW = 0;
    for (let i = 0; i < k; i++) {
      const m = means[i];
      for (const x of groups[i]) SSW += Math.pow(x - m, 2);
    }
    const dfWithin = N - k;
    const MSE = SSW / dfWithin;

    // approx q critical from t
    const alpha = 0.05;
    const tCrit = Math.abs(jStat.studentt.inv(alpha / 2, dfWithin));
    const qCritApprox = tCrit * Math.sqrt(2);

    const results = [];
    // pairwise
    for (let i = 0; i < k; i++) {
      for (let j = i + 1; j < k; j++) {
        const ni = ns[i], nj = ns[j];
        const SE = Math.sqrt((MSE / 2) * (1 / ni + 1 / nj));
        const diff = Math.abs(means[i] - means[j]);
        const q = diff / SE;
        const significant = q > qCritApprox;
        results.push({
          grupoA: names[i],
          grupoB: names[j],
          meanA: Number(means[i].toFixed(6)),
          meanB: Number(means[j].toFixed(6)),
          diferencia: Number(diff.toFixed(6)),
          q: Number(q.toFixed(4)),
          qCritApprox: Number(qCritApprox.toFixed(4)),
          significativo: significant
        });
      }
    }

    // derive simple grouping letters: greedy approach
    // sort treatments by mean desc
    const sorted = summary.slice().sort((a, b) => b.mean - a.mean);
    const letters = []; // { nombre, letter }
    let currentLetterCharCode = 65; // 'A'
    for (let i = 0; i < sorted.length; i++) {
      const t = sorted[i];
      // check if can share letter with any earlier assigned group where not significantly different
      let assigned = false;
      for (let g of letters) {
        // find pairwise result between t.nombre and g.nombre (either order)
        const pair = results.find(r => (r.grupoA === t.nombre && r.grupoB === g.nombre) || (r.grupoA === g.nombre && r.grupoB === t.nombre));
        if (pair) {
          if (!pair.significativo) {
            // can share letter
            g.members.push(t.nombre);
            assigned = true;
            break;
          }
        } else {
          // no pair means maybe only one present — allow same
          g.members.push(t.nombre);
          assigned = true;
          break;
        }
      }
      if (!assigned) {
        letters.push({ letter: String.fromCharCode(currentLetterCharCode), members: [t.nombre] });
        currentLetterCharCode++;
      }
    }
    // flatten letters to mapping
    const mapping = [];
    for (const g of letters) {
      for (const name of g.members) mapping.push({ nombre: name, letter: g.letter });
    }

    setTukeyResults(results);
    setGroupLetters(mapping);
    return results;
  };

  // --------- Generar gráficos (Chart.js) ----------
  // main chart: lines per treatment (promedios por repetición). Tooltip includes planta info by showing plant means in tooltip.
  const generateMainChart = () => {
    const { result, maxRep } = computeTreatmentRepMeans();
    const labels = [];
    for (let i = 1; i <= maxRep; i++) labels.push(`R${i}`);

    const datasets = result
      .filter(t => t.repMeans.some(v => v !== null))
      .map((t, idx) => ({
        label: t.nombre,
        data: t.repMeans.map(v => v === null ? null : Number(v.toFixed(4))),
        borderColor: `hsl(${(idx * 70) % 360} 80% 45%)`,
        backgroundColor: `hsl(${(idx * 70) % 360} 80% 45%)`,
        spanGaps: true,
        tension: 0.3,
        pointRadius: 4
      }));

    // destroy previous
    if (mainChartInst.current) {
      try { mainChartInst.current.destroy(); } catch(e) {}
      mainChartInst.current = null;
    }

    const ctx = mainChartRef.current;
    if (!ctx) return;
    mainChartInst.current = new Chart(ctx, {
      type: 'line',
      data: { labels, datasets },
      options: {
        responsive: false,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom', labels: { boxWidth: 8, font: { size: 11 } } },
          tooltip: {
            callbacks: {
              // Include plant means in tooltip summary (compute on the fly)
              footer: (items) => {
                // items: array of points hovered
                // We'll show per treatment the plant means (if any)
                const lines = [];
                for (const it of items) {
                  const trName = it.dataset.label;
                  const pm = computePlantMeansPerTreatment()[trName] || [];
                  const s = pm.map(p => `${p.plantaNombre}:${Number((p.mean||0).toFixed(3))}`).join(", ");
                  lines.push(`${trName} -> ${s}`);
                }
                return lines.join("\n");
              }
            }
          }
        },
        scales: {
          x: { title: { display: true, text: 'Repetición' } },
          y: { title: { display: true, text: 'Valor' }, beginAtZero: false }
        }
      }
    });

    setShowChart(true);
  };

  // comparison chart: bar chart of mean per treatment with error bars (sd / sqrt(n))
  const generateComparisonChart = () => {
    const summary = computeTreatmentSummary().filter(s => s.n > 0);
    if (summary.length === 0) return;
    const labels = summary.map(s => s.nombre);
    const means = summary.map(s => s.mean || 0);
    const ses = summary.map(s => s.n > 0 ? (s.sd / Math.sqrt(s.n)) : 0);

    // destroy previous
    if (compChartInst.current) {
      try { compChartInst.current.destroy(); } catch(e) {}
      compChartInst.current = null;
    }

    const ctx = compChartRef.current;
    if (!ctx) return;

    // We'll draw bars normally and draw error bars using plugin (custom afterDatasetsDraw)
    compChartInst.current = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Media por tratamiento',
          data: means,
          backgroundColor: labels.map((_, i) => `hsl(${(i*70)%360} 80% 50%)`)
        }]
      },
      options: {
        responsive: false,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          y: { beginAtZero: false, title: { display: true, text: 'Media' } }
        }
      },
      plugins: [{
        id: 'errorBarsPlugin',
        afterDatasetsDraw(chart, args, options) {
          const {ctx, data, chartArea: area, scales} = chart;
          const dataset = data.datasets[0];
          ctx.save();
          ctx.strokeStyle = '#000';
          ctx.lineWidth = 1.2;
          dataset.data.forEach((v, idx) => {
            const x = chart.getDatasetMeta(0).data[idx].x;
            const y = scales.y.getPixelForValue(v);
            const se = ses[idx] || 0;
            const yTop = scales.y.getPixelForValue(v + se);
            const yBottom = scales.y.getPixelForValue(v - se);
            // vertical line
            ctx.beginPath();
            ctx.moveTo(x, yTop);
            ctx.lineTo(x, yBottom);
            ctx.stroke();
            // caps
            ctx.beginPath();
            ctx.moveTo(x - 6, yTop);
            ctx.lineTo(x + 6, yTop);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(x - 6, yBottom);
            ctx.lineTo(x + 6, yBottom);
            ctx.stroke();
          });
          ctx.restore();
        }
      }]
    });
  };

  // handler that runs ANOVA and Tukey, then draws comparison chart and main chart
  const runAnovaAndTukeyAndCharts = () => {
    const an = runAnovaOnPlantMeans();
    runTukey();
    generateComparisonChart();
    generateMainChart();
    return an;
  };

  // ----------------------------
  //  EXPORT TO EXCEL (3 sheets) + embed PNGs
  // ----------------------------
  const exportToExcelWithCharts = async () => {
    // Prepare data:
    const rawRows = rows.map(r => ({
      Variable: variable?.nombre || "",
      Fecha: r.fecha || "",
      Tratamiento: r.tratamientoNombre || "",
      Planta: plantas.find(p => p.id === r.plantaId)?.nombre || r.plantaId,
      Repeticion: r.repeticion,
      Valor: r.valor
    }));

    const plantMeansObj = computePlantMeansPerTreatment();
    const treatmentSummary = computeTreatmentSummary();
    const plantRows = [];
    for (const tName of Object.keys(plantMeansObj)) {
      for (const p of plantMeansObj[tName]) {
        plantRows.push({
          Tratamiento: tName,
          Planta: p.plantaNombre,
          Promedio_por_planta: p.mean != null ? Number(p.mean.toFixed(6)) : null
        });
      }
    }

    // Excel workbook
    const wb = new ExcelJS.Workbook();
    const ws1 = wb.addWorksheet('Datos');
    ws1.columns = [
      { header: 'Variable', key: 'Variable', width: 20 },
      { header: 'Fecha', key: 'Fecha', width: 14 },
      { header: 'Tratamiento', key: 'Tratamiento', width: 18 },
      { header: 'Planta', key: 'Planta', width: 14 },
      { header: 'Repeticion', key: 'Repeticion', width: 12 },
      { header: 'Valor', key: 'Valor', width: 12 }
    ];
    rawRows.forEach(r => ws1.addRow(r));

    const ws2 = wb.addWorksheet('Promedio_Tratamiento');
    ws2.columns = [
      { header: 'Tratamiento', key: 'Tratamiento', width: 20 },
      { header: 'Promedio', key: 'Promedio', width: 14 },
      { header: 'n_planta', key: 'n_planta', width: 10 },
      { header: 'sd', key: 'sd', width: 10 }
    ];
    treatmentSummary.forEach(s => ws2.addRow({
      Tratamiento: s.nombre,
      Promedio: s.mean != null ? Number(s.mean.toFixed(6)) : null,
      n_planta: s.n,
      sd: s.sd != null ? Number(s.sd.toFixed(6)) : null
    }));

    const ws3 = wb.addWorksheet('Promedio_Por_Planta');
    ws3.columns = [
      { header: 'Tratamiento', key: 'Tratamiento', width: 20 },
      { header: 'Planta', key: 'Planta', width: 18 },
      { header: 'Promedio_por_planta', key: 'Promedio_por_planta', width: 18 }
    ];
    plantRows.forEach(r => ws3.addRow(r));

    // Tukey sheet
    const tuk = tukeyResults.length ? tukeyResults : runTukey();
    if (tuk && tuk.length > 0) {
      const wsT = wb.addWorksheet('Tukey_HSD');
      wsT.columns = [
        { header: 'Grupo A', key: 'grupoA', width: 20 },
        { header: 'Grupo B', key: 'grupoB', width: 20 },
        { header: 'Diferencia', key: 'diferencia', width: 12 },
        { header: 'q', key: 'q', width: 10 },
        { header: 'qCritApprox', key: 'qCritApprox', width: 12 },
        { header: 'Significativo', key: 'significativo', width: 12 }
      ];
      tuk.forEach(r => wsT.addRow({
        grupoA: r.grupoA,
        grupoB: r.grupoB,
        diferencia: r.diferencia,
        q: r.q,
        qCritApprox: r.qCritApprox,
        significativo: r.significativo ? 'Sí' : 'No'
      }));
    }

    // insert charts images (if exist)
    try {
      if (mainChartInst.current) {
        const dataUrl = mainChartInst.current.toBase64Image();
        const base64 = dataUrl.split(',')[1];
        const imgId = wb.addImage({ base64, extension: 'png' });
        ws2.addImage(imgId, { tl: { col: 3, row: 1 }, ext: { width: 480, height: 260 } });
      }
      if (compChartInst.current) {
        const dataUrl2 = compChartInst.current.toBase64Image();
        const base642 = dataUrl2.split(',')[1];
        const imgId2 = wb.addImage({ base64: base642, extension: 'png' });
        ws3.addImage(imgId2, { tl: { col: 3, row: 1 }, ext: { width: 420, height: 220 } });
      }
    } catch (err) {
      console.warn('No se pudieron incrustar imágenes:', err);
    }

    // export
    try {
      const buf = await wb.xlsx.writeBuffer();
      const blob = new Blob([buf], { type: 'application/octet-stream' });
      saveAs(blob, `analisis_variable_${variable?.nombre || variableId || 'X'}.xlsx`);
      setMensaje('Excel generado.');
    } catch (err) {
      console.error('Error generando Excel:', err);
      setMensaje('Error generando Excel (revisa consola).');
    }
  };

  // -------------
  // RENDER
  // -------------
  return (
    <div className="vf-container" style={{ display: "block" }}>
      <h1 className="vf-title">Variable: {variable?.nombre || "Cargando..."}</h1>

      {mensaje && <div className="vf-message">{mensaje}</div>}

      <div className="vf-controls">
        <button className="vf-btn vf-btn-add" onClick={addRow}>
          ➕ Agregar repetición
        </button>
        <small className="vf-help">
          Añade una fila: selecciona un tratamiento existente o escribe uno nuevo, planta, repetición y valor.
        </small>
      </div>

      {/* ---------- Tabla original (sin cambios) ---------- */}
      <div className="vf-table-wrapper">
        <table className="vf-table">
          <thead>
            <tr>
              <th>Variable</th>
              <th>Fecha</th>
              <th>Tratamiento</th>
              <th>Planta</th>
              <th>Repetición</th>
              <th>Valor</th>
              <th>Acciones</th>
            </tr>
          </thead>

          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan="7" style={{ textAlign: "center" }}>
                  No hay repeticiones registradas para esta variable.
                </td>
              </tr>
            )}

            {rows.map((row, idx) => (
              <tr key={idx}>
                <td>{variable?.nombre}</td>
                <td>{row.fecha || "-"}</td>

                {/* TRATAMIENTO */}
                <td>
                  {row.editing ? (
                    <>
                      <select
                        value={row.tratamientoId || ""}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val) {
                            const tr = tratamientos.find((t) => t.id === Number(val));
                            setRowField(idx, "tratamientoId", Number(val));
                            setRowField(idx, "tratamientoNombre", tr?.nombre || "");
                            setRowField(idx, "plantaId", tr?.planta || "");
                          } else {
                            setRowField(idx, "tratamientoId", "");
                            setRowField(idx, "tratamientoNombre", "");
                          }
                        }}
                      >
                        {treatmentOptions.map((opt) => (
                          <option key={opt.id ?? ""} value={opt.id ?? ""}>
                            {opt.nombre ?? opt}
                          </option>
                        ))}
                      </select>

                      <input
                        placeholder="Nombre del tratamiento"
                        value={row.tratamientoNombre || ""}
                        onChange={(e) => setRowField(idx, "tratamientoNombre", e.target.value)}
                        style={{ marginTop: 6 }}
                      />
                    </>
                  ) : (
                    row.tratamientoNombre || "-"
                  )}
                </td>

                {/* PLANTA */}
                <td>
                  {row.editing ? (
                    <select
                      value={row.plantaId || ""}
                      onChange={(e) => setRowField(idx, "plantaId", Number(e.target.value))}
                    >
                      <option value="">-- Seleccionar planta --</option>
                      {plantas.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nombre}
                        </option>
                      ))}
                    </select>
                  ) : (
                    plantas.find((p) => p.id === row.plantaId)?.nombre || "-"
                  )}
                </td>

                {/* REPETICIÓN */}
                <td>
                  {row.editing ? (
                    <input
                      type="number"
                      min="1"
                      value={row.repeticion}
                      onChange={(e) => setRowField(idx, "repeticion", e.target.value)}
                    />
                  ) : (
                    row.repeticion
                  )}
                </td>

                {/* VALOR */}
                <td>
                  {row.editing ? (
                    <input
                      type="number"
                      step="any"
                      value={row.valor}
                      onChange={(e) => setRowField(idx, "valor", e.target.value)}
                    />
                  ) : (
                    row.valor
                  )}
                </td>

                {/* ACCIONES */}
                <td className="vf-actions">
                  {row.editing ? (
                    <>
                      <button className="vf-btn vf-btn-save" onClick={() => saveRow(idx)}>
                        Guardar
                      </button>
                      <button
                        className="vf-btn vf-btn-cancel"
                        onClick={() => {
                          if (!row.id) {
                            setRows((prev) => prev.filter((_, i) => i !== idx));
                          } else {
                            toggleEdit(idx, false);
                            loadAllInternal();
                          }
                        }}
                      >
                        Cancelar
                      </button>
                    </>
                  ) : (
                    <>
                      <button className="vf-btn vf-btn-edit" onClick={() => toggleEdit(idx, true)}>
                        Editar
                      </button>
                      <button className="vf-btn vf-btn-delete" onClick={() => deleteRow(idx)}>
                        Borrar
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ========== SECCIÓN A (AL FINAL) ========== */}
      <div style={{ marginTop: 32, borderTop: "1px solid #f2f6f8ff", paddingTop: 18 }}>
        <h2 style={{ fontSize: 18, marginBottom: 8 }}>Análisis avanzado (ANOVA + Tukey)</h2>

        <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 12, flexWrap: 'wrap' }}>
          <button className="vf-btn" onClick={() => { runAnovaAndTukeyAndCharts(); }} style={{ padding: "8px 12px" }}>
            ▶ Ejecutar ANOVA + Tukey + Gráficos
          </button>

          <button className="vf-btn" onClick={() => { generateMainChart(); }} style={{ padding: "8px 12px" }}>
            📊 Generar gráfico (líneas)
          </button>

          <button className="vf-btn" onClick={() => { generateComparisonChart(); }} style={{ padding: "8px 12px" }}>
            📉 Gráfico comparación (medias ± SE)
          </button>

          <button className="vf-btn" onClick={() => { runTukey(); }} style={{ padding: "8px 12px" }}>
            📈 Calcular Tukey HSD
          </button>

          <button className="vf-btn" onClick={() => exportToExcelWithCharts()} style={{ padding: "8px 12px" }}>
            ⤓ Exportar a Excel (con gráficos)
          </button>

          <small style={{ color: "#7f8fa4", marginLeft: 6 }}>
            (Gráfico líneas: promedio por repetición; Comparación: medias por tratamiento con error estándar)
          </small>
        </div>

        {/* Row: main chart + comparison chart */}
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ width: 520, height: 260, border: "1px solid #eee", padding: 8, borderRadius: 8 }}>
            <div style={{ fontSize: 13, marginBottom: 6 }}>Líneas — Promedio por repetición (por tratamiento). Tooltip incluye plantas.</div>
            <canvas ref={mainChartRef} width={520} height={240} />
          </div>

          <div style={{ width: 420, height: 260, border: "1px solid #eee", padding: 8, borderRadius: 8 }}>
            <div style={{ fontSize: 13, marginBottom: 6 }}>Comparación — Media por tratamiento ± SE (visual ANOVA)</div>
            <canvas ref={compChartRef} width={420} height={240} />
          </div>
        </div>

        {/* ANOVA summary */}
        <div style={{ marginTop: 14 }}>
          <h3 style={{ marginBottom: 8 }}>ANOVA (medias por planta)</h3>
          {anovaResult ? (
            <div style={{ background: "#0b1324", color: "#dff", padding: 10, borderRadius: 6 }}>
              <div><strong>F</strong> = {anovaResult.F.toFixed(4)} — <strong>p</strong> = {anovaResult.pValue.toExponential(4)}</div>
              <div style={{ marginTop: 6 }}>{anovaResult.conclusion}</div>
            </div>
          ) : (
            <div style={{ color: "#f88" }}>No hay suficientes datos para ANOVA (se necesitan al menos 2 tratamientos con observaciones).</div>
          )}
        </div>

        {/* Tukey results + grouping letters */}
        <div style={{ marginTop: 14 }}>
          <h3 style={{ marginBottom: 8 }}>Tukey HSD (aprox.)</h3>

          {tukeyResults && tukeyResults.length > 0 ? (
            <div style={{ display: "flex", gap: 16, alignItems: "flex-start", flexWrap: 'wrap' }}>
              <div style={{ width: 520 }}>
                <table className="vf-table">
                  <thead>
                    <tr>
                      <th>Grupo A</th><th>Grupo B</th><th>Diferencia</th><th>q</th><th>q_crit</th><th>Significativo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tukeyResults.map((r,i) => (
                      <tr key={i}>
                        <td>{r.grupoA}</td>
                        <td>{r.grupoB}</td>
                        <td>{r.diferencia}</td>
                        <td>{r.q}</td>
                        <td>{r.qCritApprox}</td>
                        <td style={{ color: r.significativo ? '#e11d48' : '#0f766e' }}>{r.significativo ? 'Sí' : 'No'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div style={{ width: 1400 }}>
                <h4>Grupos (letras)</h4>
                <div style={{ background: '#faf2f2ff', padding:'2px 6px', borderRadius: 6 }}>
                  {groupLetters.length === 0 ? (
                    <div style={{ color: '#666' }}>No hay agrupaciones (ejecuta Tukey)</div>
                  ) : (
                    groupLetters.map((g, i) => (
                      <div key={i} style={{ marginBottom: 6 }}>
                        <strong>{g.nombre}</strong> — <span style={{ fontSize: 18, background: '#eef', padding: '1px 6px', borderRadius: 4 }}>{g.letter}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div style={{ color: '#f88' }}>Ejecuta Tukey para ver comparaciones.</div>
          )}
        </div>

      </div>
      {/* ========== FIN SECCIÓN A ========== */}
    </div>
  );
}
