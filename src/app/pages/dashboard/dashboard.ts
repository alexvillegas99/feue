import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  NgApexchartsModule,
  ApexAxisChartSeries,
  ApexChart,
  ApexXAxis,
  ApexDataLabels,
  ApexStroke,
  ApexFill,
  ApexTooltip,
  ApexYAxis,
  ApexLegend,
  ApexNonAxisChartSeries,
} from 'ng-apexcharts';
import { FacultadService } from '../../services/facultad.service';
import { DashboardService } from '../../services/dashboard.service';
  import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
export type BarChartOptions = {
  series: ApexAxisChartSeries;
  chart: ApexChart;
  xaxis: ApexXAxis;
  dataLabels: ApexDataLabels;
  stroke: ApexStroke;
  fill: ApexFill;
  tooltip: ApexTooltip;
  yaxis: ApexYAxis | ApexYAxis[];
  legend: ApexLegend;
};

export type DonutChartOptions = {
  series: ApexNonAxisChartSeries;
  chart: ApexChart;
  labels: string[];
  legend: ApexLegend;
  tooltip: ApexTooltip;
};

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, NgApexchartsModule, FormsModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard implements OnInit {
  facultades: any[] = [];
  selectedFacultadId: string | null = null;

  data: any | null = null;
  loading = false;
  error: string | null = null;

  barChartOptions: BarChartOptions = {
    series: [],
    chart: { type: 'bar', height: 320 },
    xaxis: { categories: [] },
    dataLabels: { enabled: false },
    stroke: { show: false },
    fill: { opacity: 1 },
    tooltip: {},
    yaxis: {},
    legend: {},
  };

  donutChartOptions: DonutChartOptions | null = null;

  constructor(
    private dashboardService: DashboardService,
    private facultadService: FacultadService,
  ) {}

  ngOnInit(): void {
    this.loadFacultades();
  }

  // 1) Cargar facultades y seleccionar una por defecto
  private loadFacultades(): void {
    this.loading = true;
    this.error = null;

    this.facultadService.getFacultades().subscribe({
      next: (facultades) => {
        this.facultades = facultades;

        if (facultades.length > 0) {
          this.selectedFacultadId = facultades[0]._id;
          this.loadDashboard();
        } else {
          this.loading = false;
        }
      },
      error: () => {
        this.error = 'No se pudieron cargar las facultades.';
        this.loading = false;
      },
    });
  }

  // 2) Cuando el usuario cambia de facultad en el select
  onFacultadChange(): void {
    if (!this.selectedFacultadId) return;
    this.loadDashboard();
  }

  // Botón de recarga: vuelve a consultar la facultad actual
  reloadCurrentFacultad(): void {
    if (!this.selectedFacultadId) return;
    this.loadDashboard();
  }

  // 3) Llamar al backend del dashboard
  private loadDashboard(): void {
    if (!this.selectedFacultadId) return;

    this.loading = true;
    this.error = null;

    this.dashboardService.getAsoDashboard(this.selectedFacultadId).subscribe({
      next: (res) => {
        this.data = res;
      console.log('Dashboard data:', this.data);
        this.buildCharts();
        this.loading = false;
      },
      error: () => {
        this.error = 'No se pudo cargar la información de la facultad.';
        this.loading = false;
      },
    });
  }


 // 4) Construir ambos gráficos
private buildCharts(): void {
  if (!this.data || !this.data.listas) {
    this.barChartOptions.series = [];
    this.barChartOptions.xaxis = { categories: [] };
    this.donutChartOptions = null;
    return;
  }

  // ===============================
  //   📊 BARRAS CON LISTAS + BLANCO + NULO
  // ===============================

  const categorias = this.data.listas.map((l: any) => l.nombre);
  const votos = this.data.listas.map((l: any) => l.votos);
  const porcentajes = this.data.listas.map((l: any) =>
    Number(l.porcentajeSobreVotantes.toFixed(2)),
  );

  const totalBlanco = this.data.totalBlanco || 0;
  const totalNulo = this.data.totalNulo || 0;
  const totalVotantes = this.data.totalVotantes || 1;

  // ➕ Agregar categorías adicionales
  categorias.push('Blanco', 'Nulo');
  votos.push(totalBlanco, totalNulo);

  // Calcular % para blanco y nulo
  const porcBlanco = Number(((totalBlanco / totalVotantes) * 100).toFixed(2));
  const porcNulo = Number(((totalNulo / totalVotantes) * 100).toFixed(2));
  porcentajes.push(porcBlanco, porcNulo);

  // 🔧 Ajustes visuales según cantidad de categorías
  const totalCategorias = categorias.length;
  const muchasCategorias = totalCategorias >= 5; // 5 o más (incluye blanco/nulo)

  this.barChartOptions = {
    series: [
      { name: 'Votos', data: votos },
      { name: '% sobre votantes', data: porcentajes },
    ],
    chart: {
      type: 'bar',
      height: muchasCategorias ? 420 : 350, // más alto si hay muchas barras
      toolbar: { show: false },
    },
    xaxis: {
      categories: categorias,
      labels: {
        rotate: muchasCategorias ? -35 : -20,
        style: {
          fontSize: muchasCategorias ? '9px' : '11px',
        },
      },
    },
    yaxis: {
      title: {
        text: 'Votos / %',
      },
    },
    dataLabels: {
      enabled: !muchasCategorias, // si hay muchas, ocultamos los valores encima
      style: {
        fontSize: '10px',
      },
    },
    stroke: {
      show: true,
      width: 2,
    },
    fill: {
      opacity: 0.9,
    },
    legend: {
      position: 'top',
    },
    tooltip: {
      shared: true,
      intersect: false,
    },
  };

  // ===============================
  //   🍩 GRÁFICO DONUT VALIDOS / BLANCO / NULO
  // ===============================

  let totalValidos = this.data.totalVotosAso - totalBlanco - totalNulo;
  if (totalValidos < 0) totalValidos = 0;

  this.donutChartOptions = {
    series: [totalValidos, totalBlanco, totalNulo],
    chart: { type: 'donut', height: 250 },
    labels: ['Votos válidos', 'Blancos', 'Nulos'],
    legend: { position: 'bottom' },
    tooltip: { y: { formatter: (v) => `${v} votos` } },
  };
}



  // Helpers para la vista
  get participacionTexto(): string {
    if (!this.data) return '-';
    return `${this.data.porcentajeParticipacion.toFixed(1)} %`;
  }

  get totalListas(): number {
    return this.data?.listas.length || 0;
  }

    get listasConBlancoNulo(): any[] {
    if (!this.data) return [];

    const base = this.data.listas || [];

    const totalVotantes = this.data.totalVotantes || 1;
    const totalEstudiantes = this.data.totalEstudiantes || 1;

    const totalBlanco = this.data.totalBlanco || 0;
    const totalNulo = this.data.totalNulo || 0;

    const porcentajeBlancoVotantes =
      totalVotantes > 0 ? Number(((totalBlanco / totalVotantes) * 100).toFixed(1)) : 0;
    const porcentajeBlancoEstudiantes =
      totalEstudiantes > 0 ? Number(((totalBlanco / totalEstudiantes) * 100).toFixed(1)) : 0;

    const porcentajeNuloVotantes =
      totalVotantes > 0 ? Number(((totalNulo / totalVotantes) * 100).toFixed(1)) : 0;
    const porcentajeNuloEstudiantes =
      totalEstudiantes > 0 ? Number(((totalNulo / totalEstudiantes) * 100).toFixed(1)) : 0;

    const filaBlanco = {
      nombre: 'Votos en blanco',
      votos: totalBlanco,
      porcentajeSobreVotantes: porcentajeBlancoVotantes,
      porcentajeSobreEstudiantes: porcentajeBlancoEstudiantes,
    };

    const filaNulo = {
      nombre: 'Votos nulos',
      votos: totalNulo,
      porcentajeSobreVotantes: porcentajeNuloVotantes,
      porcentajeSobreEstudiantes: porcentajeNuloEstudiantes,
    };

    return [...base, filaBlanco, filaNulo];
  }




async exportPDF() {
  if (!this.data) return;

  const pdf = new jsPDF('p', 'mm', 'a4');

  const participacion = Number(this.data.porcentajeParticipacion || 0).toFixed(2);
  const totalEstudiantes = this.data.totalEstudiantes ?? 0;
  const totalVotantes = this.data.totalVotantes ?? 0;
  const totalBlanco = this.data.totalBlanco ?? 0;
  const totalNulo = this.data.totalNulo ?? 0;
  const totalVotosAso = this.data.totalVotosAso ?? 0;

  const totalValidos = Math.max(totalVotosAso - totalBlanco - totalNulo, 0);
  const pctValidos = totalVotosAso > 0 ? ((totalValidos / totalVotosAso) * 100).toFixed(2) : '0.00';
  const pctBlanco = totalVotosAso > 0 ? ((totalBlanco / totalVotosAso) * 100).toFixed(2) : '0.00';
  const pctNulo = totalVotosAso > 0 ? ((totalNulo / totalVotosAso) * 100).toFixed(2) : '0.00';

  // ---------- ENCABEZADO ----------
  pdf.setFontSize(16);
  pdf.text(`Reporte de participación - ${this.data.facultadNombre}`, 10, 15);

  pdf.setFontSize(11);
  pdf.text(`Total Estudiantes: ${totalEstudiantes}`, 10, 25);
  pdf.text(`Total Votantes: ${totalVotantes}`, 10, 32);
  pdf.text(
    `Participación: ${participacion} %`,
    10,
    39,
  );
  pdf.text(
    `Votos Aso: ${totalVotosAso}  |  Blancos: ${totalBlanco}  |  Nulos: ${totalNulo}`,
    10,
    46,
  );

  let currentY = 55;

  // ---------- GRÁFICO DE BARRAS ----------
  const barContainer = document.getElementById('chartBarContainer') as HTMLElement | null;
  if (barContainer) {
    const canvas = await html2canvas(barContainer);
    const imgData = canvas.toDataURL('image/png');
    pdf.addImage(imgData, 'PNG', 10, currentY, 190, 70);
    currentY += 80;
  }

  // ---------- GRÁFICO DONUT ----------
  const donutContainer = document.getElementById('chartDonutContainer') as HTMLElement | null;
  if (donutContainer) {
    const canvas = await html2canvas(donutContainer);
    const imgData = canvas.toDataURL('image/png');
    // centramos un poco el donut
    pdf.addImage(imgData, 'PNG', 25, currentY, 160, 70);
    currentY += 80;
  }

  // ---------- RESUMEN DE DISTRIBUCIÓN ----------
  if (currentY > 250) {
    pdf.addPage();
    currentY = 20;
  }

  pdf.setFontSize(13);
  pdf.text('Distribución de votos (detallada)', 10, currentY);
  currentY += 7;

  pdf.setFontSize(10);
  pdf.text(`Válidos: ${totalValidos} (${pctValidos} %)`, 10, currentY);
  currentY += 6;
  pdf.text(`Blancos: ${totalBlanco} (${pctBlanco} %)`, 10, currentY);
  currentY += 6;
  pdf.text(`Nulos: ${totalNulo} (${pctNulo} %)`, 10, currentY);
  currentY += 10;

  // ---------- DETALLE POR LISTA ----------
  if (currentY > 260) {
    pdf.addPage();
    currentY = 20;
  }

  pdf.setFontSize(13);
  pdf.text('Detalle por lista', 10, currentY);
  currentY += 7;

  pdf.setFontSize(10);
  let y = currentY;

  this.listasConBlancoNulo.forEach((l: any) => {
    const pctVot = Number(l.porcentajeSobreVotantes || 0).toFixed(2);
    const pctEst = Number(l.porcentajeSobreEstudiantes || 0).toFixed(2);

    const line = `${l.nombre}: votos=${l.votos} | %Votantes=${pctVot} % | %Estudiantes=${pctEst} %`;

    if (y > 280) {
      pdf.addPage();
      y = 20;
    }
    pdf.text(line, 10, y);
    y += 6;
  });

  pdf.save(`reporte-${this.data.facultadNombre}.pdf`);
}
exportExcel() {
  if (!this.data) return;

  const facultadNombre = this.data.facultadNombre ?? '';
  const totalEstudiantes = this.data.totalEstudiantes ?? 0;
  const totalVotantes = this.data.totalVotantes ?? 0;
  const totalVotosAso = this.data.totalVotosAso ?? 0;
  const totalBlanco = this.data.totalBlanco ?? 0;
  const totalNulo = this.data.totalNulo ?? 0;

  const totalValidos = Math.max(totalVotosAso - totalBlanco - totalNulo, 0);

  const participacion = totalEstudiantes > 0
    ? Number(((totalVotantes / totalEstudiantes) * 100).toFixed(2))
    : 0;

  const pctValidos = totalVotosAso > 0
    ? Number(((totalValidos / totalVotosAso) * 100).toFixed(2))
    : 0;

  const pctBlanco = totalVotosAso > 0
    ? Number(((totalBlanco / totalVotosAso) * 100).toFixed(2))
    : 0;

  const pctNulo = totalVotosAso > 0
    ? Number(((totalNulo / totalVotosAso) * 100).toFixed(2))
    : 0;

  // ============================
  //  📄 Hoja 1: RESUMEN
  // ============================
  const resumenSheetData = [
    {
      Facultad: facultadNombre,
      TotalEstudiantes: totalEstudiantes,
      TotalVotantes: totalVotantes,
      TotalVotosAso: totalVotosAso,
      VotosValidos: totalValidos,
      VotosBlanco: totalBlanco,
      VotosNulo: totalNulo,
      ParticipacionPorcentaje: participacion, // 2 decimales
    },
  ];

  const resumenSheet = XLSX.utils.json_to_sheet(resumenSheetData);
  resumenSheet['!cols'] = [
    { wch: 30 },
    { wch: 18 },
    { wch: 18 },
    { wch: 18 },
    { wch: 15 },
    { wch: 15 },
    { wch: 15 },
    { wch: 24 },
  ];

  // ============================
  //  📊 Hoja 2: DISTRIBUCIÓN
  // ============================
  const distribucionSheetData = [
    {
      Tipo: 'Votos válidos',
      Cantidad: totalValidos,
      Porcentaje: pctValidos,
    },
    {
      Tipo: 'Blancos',
      Cantidad: totalBlanco,
      Porcentaje: pctBlanco,
    },
    {
      Tipo: 'Nulos',
      Cantidad: totalNulo,
      Porcentaje: pctNulo,
    },
  ];

  const distribucionSheet = XLSX.utils.json_to_sheet(distribucionSheetData);
  distribucionSheet['!cols'] = [
    { wch: 20 },
    { wch: 12 },
    { wch: 15 },
  ];

  // ============================
  //  📋 Hoja 3: DETALLE POR LISTA
  // ============================
  const detalleSheetData = this.listasConBlancoNulo.map((l: any) => ({
    Lista: l.nombre,
    Votos: l.votos,
    PorcentajeSobreVotantes: Number(
      (l.porcentajeSobreVotantes ?? 0).toFixed(2),
    ),
    PorcentajeSobreEstudiantes: Number(
      (l.porcentajeSobreEstudiantes ?? 0).toFixed(2),
    ),
  }));

  const detalleSheet = XLSX.utils.json_to_sheet(detalleSheetData);
  detalleSheet['!cols'] = [
    { wch: 30 },
    { wch: 10 },
    { wch: 26 },
    { wch: 28 },
  ];

  // ============================
  //  📚 Crear libro y descargar
  // ============================
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, resumenSheet, 'Resumen');
  XLSX.utils.book_append_sheet(wb, distribucionSheet, 'Distribución');
  XLSX.utils.book_append_sheet(wb, detalleSheet, 'Detalle por lista');

  const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([excelBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });

  saveAs(blob, `reporte-${facultadNombre}.xlsx`);
}


}
