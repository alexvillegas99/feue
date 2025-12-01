import { Injectable } from '@angular/core';
import pdfMake from 'pdfmake/build/pdfmake';
import pdfFonts from 'pdfmake/build/vfs_fonts';
import type { TDocumentDefinitions } from 'pdfmake/interfaces';
import * as QRCode from 'qrcode';

(pdfMake as any).vfs = (pdfFonts as any).vfs;

export interface DatosCertificado {
  nombre: string;
  email: string;
  cedula: string;
  facultad: string;
  fechaVotacion: string; // ej: '25/11/2025'
  id: string;
}


@Injectable({ providedIn: 'root' })
export class CertificadoVotacionService {




async generarCertificado(datos: DatosCertificado): Promise<void> {
  const uuid = datos.id;

  const fechaDescarga = new Date();
  const fechaDescargaTexto = fechaDescarga.toLocaleDateString('es-EC', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const horaDescargaTexto = fechaDescarga.toLocaleTimeString('es-EC', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const qrData = await QRCode.toDataURL(uuid, { width: 140, margin: 1 });

  const docDefinition: TDocumentDefinitions = {
    pageSize: 'A4',
    pageMargins: [40, 40, 40, 40],
    info: {
      title: 'Certificado Digital de Votación',
      author: 'FEUE UTA',
    },

    // Marco rojo
    background: [
      {
        canvas: [
          {
            type: 'rect',
            x: 20,
            y: 20,
            w: 555,
            h: 802,
            lineWidth: 3,
            r: 12,
            lineColor: '#a5161d',
          },
        ],
      },
    ],

    content: [
      // HEADER
      {
        text: 'FEUE · UNIVERSIDAD TÉCNICA DE AMBATO',
        alignment: 'center',
        fontSize: 12,
        color: '#1d4ed8',
        bold: true,
        margin: [0, 0, 0, 10],
      },
      {
        text: 'CERTIFICADO DIGITAL DE VOTACIÓN',
        alignment: 'center',
        fontSize: 18,
        bold: true,
        margin: [0, 0, 0, 6],
      },
      {
        text: 'Proceso de Elecciones Estudiantiles',
        alignment: 'center',
        fontSize: 11,
        color: '#374151',
        margin: [0, 0, 0, 16],
      },

      {
        canvas: [
          {
            type: 'line',
            x1: 0,
            y1: 0,
            x2: 475,
            y2: 0,
            lineWidth: 1.2,
            lineColor: '#1d4ed8',
          },
        ],
        margin: [0, 0, 0, 18],
      },

      // TEXTO INTRODUCTORIO
      {
        text:
          'La Federación de Estudiantes Universitarios del Ecuador (FEUE) de la Universidad Técnica de Ambato certifica que el/la estudiante detallado a continuación ha ejercido su derecho al voto en el proceso electoral estudiantil y ha generado el presente certificado digital.',
        fontSize: 11,
        lineHeight: 1.3,
        margin: [0, 0, 0, 16],
      },

      // BLOQUE DE INFORMACIÓN EN DOS COLUMNAS
      {
        columns: [
          {
            width: '50%',
            margin: [0, 0, 10, 0],
            stack: [
              { text: 'Datos del/de la estudiante', bold: true, fontSize: 11, margin: [0, 0, 0, 6] },
              {
                ul: [
                  `Nombre completo: ${datos.nombre}`,
                  `Email: ${datos.email}`,
                  `Cédula: ${datos.cedula}`,
                  `Facultad: ${datos.facultad}`,
                ],
                fontSize: 10.5,
                lineHeight: 1.3,
                margin: [6, 0, 0, 0],
              },
            ],
          },
          {
            width: '50%',
            margin: [10, 0, 0, 0],
            stack: [
              { text: 'Detalles del proceso electoral', bold: true, fontSize: 11, margin: [0, 0, 0, 6] },
              {
                ul: [
                  'Proceso: Elecciones estudiantiles FEUE · UTA',
                  `Fecha de votación: ${datos.fechaVotacion}`,
                  'Lugar: Universidad Técnica de Ambato',
                  `Fecha de descarga: ${fechaDescargaTexto} · ${horaDescargaTexto}`,
                ],
                fontSize: 10.5,
                lineHeight: 1.3,
                margin: [6, 0, 0, 0],
              },
            ],
          },
        ],
        margin: [0, 0, 0, 18],
      },

      // TEXTO FINAL
      {
        text:
          'El presente certificado digital tiene carácter informativo dentro del proceso electoral interno de la FEUE UTA y podrá ser verificado mediante el código de validación y el código QR que se muestran a continuación.',
        fontSize: 10.5,
        lineHeight: 1.3,
        margin: [0, 0, 0, 20],
      },

      // QR + CÓDIGO
      {
        alignment: 'center',
        stack: [
          {
            text: 'Verificación y firma digital',
            fontSize: 11,
            bold: true,
            margin: [0, 0, 0, 8],
          },
          {
            image: qrData,
            width: 120,
            margin: [0, 0, 0, 8],
          },
          {
            text: 'Código de validación:',
            fontSize: 9.5,
            bold: true,
            margin: [0, 2, 0, 2],
          },
          {
            text: uuid,
            fontSize: 8.5,
            color: '#374151',
          },
        ],
      },
    ],
  };

  pdfMake.createPdf(docDefinition).open();
}


}
