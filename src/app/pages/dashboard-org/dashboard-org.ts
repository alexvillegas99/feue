import { CommonModule } from '@angular/common';
import {
  Component,
  OnInit,
  ViewChild,
  ElementRef,
} from '@angular/core';
import {
  NgApexchartsModule,
  ApexAxisChartSeries,
  ApexChart,
  ApexXAxis,
  ApexDataLabels,
  ApexTooltip,
  ApexLegend,
  ApexNonAxisChartSeries,
  ApexStroke,
  ApexPlotOptions,
  ApexFill,
  ApexGrid,
} from 'ng-apexcharts';
import {
  DashboardService,
  OrganismoDashboard,
} from '../../services/dashboard.service';

import jsPDF from 'jspdf';
import * as XLSX from 'xlsx';

export type BarChartOptions = {
  series: ApexAxisChartSeries;
  chart: ApexChart;
  xaxis: ApexXAxis;
  dataLabels: ApexDataLabels;
  tooltip: ApexTooltip;
  legend: ApexLegend;
  colors?: string[];
  plotOptions?: ApexPlotOptions;
  stroke?: ApexStroke;
  fill?: ApexFill;
  grid?: ApexGrid;
};

export type DonutChartOptions = {
  series: ApexNonAxisChartSeries;
  chart: ApexChart;
  labels: string[];
  legend: ApexLegend;
  tooltip: ApexTooltip;
  colors?: string[];
  dataLabels?: ApexDataLabels;
};

@Component({
  selector: 'app-dashboard-org',
  standalone: true,
  imports: [CommonModule, NgApexchartsModule],
  templateUrl: './dashboard-org.html',
  styleUrls: ['./dashboard-org.scss'],
})
export class DashboardOrgComponent implements OnInit {
  @ViewChild('dashboardOrg') dashboardOrg!: ElementRef;

  data: any[] = [];
  loading = false;
  error: string | null = null;

  // Totales globales
  totalEstudiantesGlobal = 0;
  totalVotantesGlobal = 0;
  porcentajeParticipacionGlobal = 0;

  // gráfico global FEUE/LDU/AFU
  barChartGeneral: BarChartOptions | null = null;

  // gráficos individuales
  donutCharts: Record<string, DonutChartOptions> = {};
  barListas: Record<string, BarChartOptions> = {};
  barFacultades: Record<string, BarChartOptions> = {};

  constructor(private dashboardService: DashboardService) {}

  ngOnInit(): void {
    this.loadData();
  }

  private loadData(): void {
    this.loading = true;
    this.error = null;

    this.dashboardService.getOrganismosGlobal().subscribe({
      next: (res) => {
        this.data = res;
        this.computeGlobalTotals();
        this.buildCharts();
        this.loading = false;
      },
      error: () => {
        this.error = 'No se pudo cargar el dashboard de organismos.';
        this.loading = false;
      },
    });
  }

  // Totales globales a partir de la data que viene del backend
 private computeGlobalTotals(): void {
  // 🔹 1) Padrón global único por facultad
  // Tomamos el MAYOR padrón que aparezca para cada facultad,
  // porque AFU es un subconjunto (mujeres) del mismo padrón general.
  const padronPorFacultad = new Map<string, number>();

  this.data.forEach((o) => {
    o.facultades.forEach((f:any) => {
      const actual = padronPorFacultad.get(f.facultadId) ?? 0;
      const nuevo = f.totalEstudiantes ?? 0;
      padronPorFacultad.set(f.facultadId, Math.max(actual, nuevo));
    });
  });

  this.totalEstudiantesGlobal = Array.from(padronPorFacultad.values()).reduce(
    (acc, val) => acc + val,
    0,
  );

  // 🔹 2) Total "votantes" global como suma de votantes por organismo
  // (aquí SÍ estás contando al mismo estudiante varias veces, una por elección)
  this.totalVotantesGlobal = this.data.reduce(
    (sum, o) => sum + (o.totalVotantesOrg || 0),
    0,
  );

  // 🔹 3) Participación global como PROMEDIO de participación por organismo
  // (esto evita cosas raras como >100% si cada alumno puede votar en varios organismos)
  const totalOrganismos = this.data.length;
  this.porcentajeParticipacionGlobal =
    totalOrganismos > 0
      ? Number(
          (
            this.data.reduce(
              (sum, o) => sum + (o.porcentajeParticipacionOrg || 0),
              0,
            ) / totalOrganismos
          ).toFixed(2),
        )
      : 0;
}


  // 🔄 botón Recargar
  reload(): void {
    this.loadData();
  }

  // 📄 Descargar PDF detallado (resumen + 1 página por organismo)
  exportPDF(): void {
    if (!this.data || this.data.length === 0) {
      return;
    }

    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageWidth = pdf.internal.pageSize.getWidth();
    const margin = 15;
    let y = margin;

    // ========== PORTADA / RESUMEN GLOBAL ==========
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(16);
    pdf.text('Reporte de Votación por Organismo', pageWidth / 2, y, {
      align: 'center',
    });
    y += 10;

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);
    const fecha = new Date().toLocaleString();
    pdf.text(`Generado: ${fecha}`, margin, y);
    y += 6;

    pdf.text(
      `Padrón general (todos los organismos): ${this.totalEstudiantesGlobal} estudiantes`,
      margin,
      y,
    );
    y += 5;
    pdf.text(
      `Total estudiantes que votaron: ${this.totalVotantesGlobal}`,
      margin,
      y,
    );
    y += 5;
    pdf.text(
      `Participación global: ${this.porcentajeParticipacionGlobal}%`,
      margin,
      y,
    );
    y += 8;

    // Pequeño resumen por organismo en la portada
    pdf.setFont('helvetica', 'bold');
    pdf.text('Resumen por Organismo:', margin, y);
    y += 6;

    pdf.setFont('helvetica', 'normal');
    this.data.forEach((o:any) => {
      y = this.ensureRoom(pdf, y, margin);
      pdf.text(
        `• ${o.organismoNombre}: Padrón ${o.totalEstudiantesOrg}, Votantes ${o.totalVotantesOrg}, Part. ${o.porcentajeParticipacionOrg}%`,
        margin,
        y,
      );
      y += 5;
    });

    // ========== UNA PÁGINA POR ORGANISMO ==========
    this.data.forEach((o:any) => {
      pdf.addPage();
      y = margin;

      // Título organismo
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(14);
      pdf.text(o.organismoNombre, margin, y);
      y += 6;

      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(10);
      if (o.descripcion) {
        const desc = pdf.splitTextToSize(o.descripcion, pageWidth - 2 * margin);
        pdf.text(desc, margin, y);
        y += desc.length * 5;
      }

      // Resumen organismo
      y += 2;
      pdf.text(`Padrón: ${o.totalEstudiantesOrg} estudiantes`, margin, y);
      y += 5;
      pdf.text(`Votantes únicos: ${o.totalVotantesOrg}`, margin, y);
      y += 5;
      pdf.text(
        `Participación: ${o.porcentajeParticipacionOrg}%`,
        margin,
        y,
      );
      y += 5;

      pdf.text(`Total votos emitidos: ${o.totalVotos}`, margin, y);
      y += 5;
      pdf.text(`Válidos: ${o.totalValidos}`, margin, y);
      y += 5;
      pdf.text(`Blancos: ${o.totalBlanco}`, margin, y);
      y += 5;
      pdf.text(`Nulos: ${o.totalNulo}`, margin, y);
      y += 6;

      if (o.ganador) {
        pdf.text(
          `Lista ganadora: ${o.ganador.nombre} (${o.ganador.votos} votos, ${o.ganador.porcentajeSobreTotal}% del total de este organismo)`,
          margin,
          y,
        );
        y += 8;
      }

      // --- Listas ---
      y = this.ensureRoom(pdf, y, margin);
      pdf.setFont('helvetica', 'bold');
      pdf.text('Listas', margin, y);
      y += 6;

      pdf.setFont('helvetica', 'normal');
      pdf.text('Nombre', margin, y);
      pdf.text('Votos', margin + 60, y);
      pdf.text('% sobre válidos', margin + 80, y);
      pdf.text('% sobre total', margin + 120, y);
      y += 5;

      o.listas.forEach((l:any) => {
        y = this.ensureRoom(pdf, y, margin);
        pdf.text(String(l.nombre), margin, y);
        pdf.text(String(l.votos), margin + 60, y);
        pdf.text(String(l.porcentajeSobreValidos ?? 0) + '%', margin + 80, y);
        pdf.text(String(l.porcentajeSobreTotal ?? 0) + '%', margin + 120, y);
        y += 5;
      });

      // --- Facultades ---
      y += 4;
      y = this.ensureRoom(pdf, y, margin);
      pdf.setFont('helvetica', 'bold');
      pdf.text('Facultades', margin, y);
      y += 6;

      pdf.setFont('helvetica', 'normal');
      pdf.text('Facultad', margin, y);
      pdf.text('Padrón', margin + 55, y);
      pdf.text('Vál.', margin + 80, y);
      pdf.text('Blan.', margin + 100, y);
      pdf.text('Nulo', margin + 120, y);
      pdf.text('Total', margin + 140, y);
      pdf.text('%Part.', margin + 165, y);
      y += 5;

      o.facultades.forEach((f:any) => {
        y = this.ensureRoom(pdf, y, margin);
        pdf.text(String(f.facultadNombre), margin, y);
        pdf.text(String(f.totalEstudiantes), margin + 55, y);
        pdf.text(String(f.validos), margin + 80, y);
        pdf.text(String(f.blanco), margin + 100, y);
        pdf.text(String(f.nulo), margin + 120, y);
        pdf.text(String(f.total), margin + 140, y);
        pdf.text(String(f.porcentajeParticipacion) + '%', margin + 165, y);
        y += 5;
      });
    });

    pdf.save('reporte-organismos-detallado.pdf');
  }

  /**
   * Asegura espacio en la página, si no añade nueva y reinicia y.
   */
  private ensureRoom(pdf: jsPDF, y: number, margin: number): number {
    const pageHeight = pdf.internal.pageSize.getHeight();
    if (y > pageHeight - margin - 10) {
      pdf.addPage();
      return margin;
    }
    return y;
  }

  // 📊 Exportar Excel con una hoja por organismo + resumen
  exportExcel(): void {
    if (!this.data || this.data.length === 0) {
      return;
    }

    const wb: XLSX.WorkBook = XLSX.utils.book_new();

    // ========== Hoja RESUMEN ==========
    const resumenData: any[][] = [];
    resumenData.push([
      'Organismo',
      'Total votos',
      'Válidos',
      'Blancos',
      'Nulos',
      'Total estudiantes (padrón)',
      'Votantes únicos',
      '% participación organismo',
      'Lista ganadora',
      'Votos lista ganadora',
    ]);

    this.data.forEach((o:any) => {
      resumenData.push([
        o.organismoNombre,
        o.totalVotos,
        o.totalValidos,
        o.totalBlanco,
        o.totalNulo,
        o.totalEstudiantesOrg,
        o.totalVotantesOrg,
        o.porcentajeParticipacionOrg,
        o.ganador ? o.ganador.nombre : '',
        o.ganador ? o.ganador.votos : '',
      ]);
    });

    const resumenSheet = XLSX.utils.aoa_to_sheet(resumenData);
    XLSX.utils.book_append_sheet(wb, resumenSheet, 'Resumen');

    // ========== Hoja por organismo ==========
    this.data.forEach((o:any) => {
      const wsData: any[][] = [];

      // Header organismo
      wsData.push(['Organismo', o.organismoNombre]);
      wsData.push(['Descripción', o.descripcion || '']);
      wsData.push(['Total votos', o.totalVotos]);
      wsData.push(['Válidos', o.totalValidos]);
      wsData.push(['Blancos', o.totalBlanco]);
      wsData.push(['Nulos', o.totalNulo]);
      wsData.push(['Total estudiantes (padrón)', o.totalEstudiantesOrg]);
      wsData.push(['Votantes únicos', o.totalVotantesOrg]);
      wsData.push(['% participación organismo', o.porcentajeParticipacionOrg]);
      if (o.ganador) {
        wsData.push(['Lista ganadora', o.ganador.nombre]);
        wsData.push(['Votos lista ganadora', o.ganador.votos]);
        wsData.push([
          '% lista ganadora sobre total',
          o.ganador.porcentajeSobreTotal,
        ]);
      }
      wsData.push([]); // línea en blanco

      // Sección LISTAS
      wsData.push(['Listas']);
      wsData.push([
        'Nombre lista',
        'Votos',
        '% sobre válidos',
        '% sobre total organismo',
      ]);

      o.listas.forEach((l:any) => {
        wsData.push([
          l.nombre,
          l.votos,
          l.porcentajeSobreValidos ?? '',
          l.porcentajeSobreTotal ?? '',
        ]);
      });

      wsData.push([]); // línea en blanco

      // Sección FACULTADES
      wsData.push(['Facultades']);
      wsData.push([
        'Facultad',
        'Padrón (total estudiantes)',
        'Válidos',
        'Blancos',
        'Nulos',
        'Total votos',
        '% participación',
      ]);

      o.facultades.forEach((f:any) => {
        wsData.push([
          f.facultadNombre,
          f.totalEstudiantes,
          f.validos,
          f.blanco,
          f.nulo,
          f.total,
          f.porcentajeParticipacion,
        ]);
      });

      const safeName = this.sanitizeSheetName(o.organismoNombre);
      const ws = XLSX.utils.aoa_to_sheet(wsData);
      XLSX.utils.book_append_sheet(wb, ws, safeName);
    });

    XLSX.writeFile(wb, 'reporte-organismos.xlsx');
  }

  // Limpia nombre de hoja para Excel (sin caracteres inválidos)
  private sanitizeSheetName(name: string): string {
    const invalidChars = /[\\\/\?\*\[\]:]/g;
    let clean = name.replace(invalidChars, ' ');
    if (clean.length > 31) {
      clean = clean.substring(0, 31);
    }
    if (!clean.trim()) {
      clean = 'Hoja';
    }
    return clean;
  }

  // 🎨 Configuración de gráficos
  private buildCharts(): void {
    if (!this.data || this.data.length === 0) return;

    const coloresBase = ['#b91c1c', '#fbbf24', '#0f766e']; // rojo UTA, amarillo, teal

    // 1) Gráfico global FEUE / LDU / AFU
    this.barChartGeneral = {
      series: [
        {
          name: 'Válidos',
          data: this.data.map((o) => o.totalValidos),
        },
        {
          name: 'Blancos',
          data: this.data.map((o) => o.totalBlanco),
        },
        {
          name: 'Nulos',
          data: this.data.map((o) => o.totalNulo),
        },
      ],
      chart: {
        type: 'bar',
        height: 320,
        toolbar: { show: false },
      },
      xaxis: {
        categories: this.data.map((o) => o.organismoNombre),
        labels: {
          rotate: -15,
          style: { fontSize: '11px', colors: '#4b5563' },
        },
      },
      dataLabels: {
        enabled: true,
        style: { fontSize: '10px' },
      },
      tooltip: {
        shared: true,
        intersect: false,
      },
      legend: {
        position: 'top',
      },
      colors: coloresBase,
      plotOptions: {
        bar: {
          columnWidth: '45%',
          borderRadius: 6,
        },
      },
      stroke: {
        show: true,
        width: 2,
        colors: ['#ffffff'],
      },
      grid: {
        strokeDashArray: 4,
        borderColor: '#e5e7eb',
      },
    };

    // 2) Donut, listas y facultades por organismo
    this.data.forEach((o) => {
      // DONUT Válidos / Blanco / Nulo
      this.donutCharts[o.organismoNombre] = {
        series: [o.totalValidos, o.totalBlanco, o.totalNulo],
        chart: {
          type: 'donut',
          height: 260,
        },
        labels: ['Válidos', 'Blancos', 'Nulos'],
        legend: {
          position: 'bottom',
        },
        tooltip: {
          y: {
            formatter: (val: number) => `${val} votos`,
          },
        },
        colors: coloresBase,
        dataLabels: {
          enabled: true,
          style: {
            fontSize: '11px',
          },
          formatter: (val: number) => `${val.toFixed(1)}%`,
        },
      };

      // BARRAS por LISTAS
      this.barListas[o.organismoNombre] = {
        series: [
          {
            name: 'Votos',
            data: o.listas.map((l:any) => l.votos),
          },
        ],
        chart: {
          type: 'bar',
          height: 280,
          toolbar: { show: false },
        },
        xaxis: {
          categories: o.listas.map((l:any) => l.nombre),
          labels: {
            rotate: -15,
            style: { fontSize: '11px', colors: '#4b5563' },
          },
        },
        dataLabels: {
          enabled: true,
          style: { fontSize: '10px' },
        },
        tooltip: {
          y: {
            formatter: (val: number) => `${val} votos`,
          },
        },
        legend: {
          show: false,
        },
        colors: ['#2563eb'],
        plotOptions: {
          bar: {
            columnWidth: '45%',
            borderRadius: 6,
          },
        },
        stroke: {
          show: true,
          width: 2,
          colors: ['#ffffff'],
        },
        grid: {
          strokeDashArray: 4,
          borderColor: '#e5e7eb',
        },
      };

      // BARRAS por FACULTADES
      this.barFacultades[o.organismoNombre] = {
        series: [
          {
            name: 'Válidos',
            data: o.facultades.map((f:any) => f.validos),
          },
          {
            name: 'Blancos',
            data: o.facultades.map((f:any) => f.blanco),
          },
          {
            name: 'Nulos',
            data: o.facultades.map((f:any) => f.nulo),
          },
        ],
        chart: {
          type: 'bar',
          height: 280,
          stacked: true,
          toolbar: { show: false },
        },
        xaxis: {
          categories: o.facultades.map((f:any) => f.facultadNombre),
          labels: { style: { fontSize: '11px', colors: '#4b5563' } },
        },
        dataLabels: {
          enabled: false,
        },
        tooltip: {
          shared: true,
          intersect: false,
        },
        legend: {
          position: 'top',
        },
        colors: coloresBase,
        plotOptions: {
          bar: {
            borderRadius: 4,
          },
        },
        stroke: {
          show: true,
          width: 1,
          colors: ['#ffffff'],
        },
        grid: {
          strokeDashArray: 4,
          borderColor: '#e5e7eb',
        },
      };
    });
  }
}
