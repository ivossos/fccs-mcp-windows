import * as fs from 'fs';
import { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType } from 'docx';
export class MemoGenerator {
    async generate(result, outputPath, language = 'en') {
        const labels = this.getLabels(language);
        const doc = new Document({
            sections: [{
                    properties: {},
                    children: [
                        new Paragraph({
                            text: `${labels.investmentMemo}: ${result.companyProfile.name} (${result.companyProfile.ticker})`,
                            heading: HeadingLevel.TITLE,
                        }),
                        new Paragraph({
                            text: `${labels.date}: ${new Date().toLocaleDateString()}`,
                            heading: HeadingLevel.HEADING_3,
                        }),
                        this.createHeading(labels.executiveSummary),
                        new Paragraph({
                            children: [new TextRun(result.valuation)],
                        }),
                        new Paragraph({ text: "" }), // Spacer
                        new Paragraph({
                            children: [new TextRun(`${labels.recommendation}: ${labels.buyRecommendation}`)],
                        }),
                        this.createHeading(labels.businessOverview),
                        new Paragraph({
                            children: [new TextRun(result.companyProfile.description)],
                        }),
                        new Paragraph({ text: `${labels.segmentPerformance}:`, heading: HeadingLevel.HEADING_4 }),
                        ...result.companyProfile.segments.map(s => new Paragraph({
                            text: `- ${s.name}: $${s.revenue}M (${labels.growth}: ${(s.growth * 100).toFixed(1)}%)`,
                            bullet: { level: 0 }
                        })),
                        this.createHeading(labels.financialPerformance),
                        new Paragraph({
                            children: [new TextRun(result.growthAnalysis)],
                        }),
                        new Paragraph({
                            children: [new TextRun(result.marginAnalysis)],
                        }),
                        this.createHeading(labels.competitorAnalysis),
                        new Paragraph({
                            children: [new TextRun(result.competitorComparison)],
                        }),
                        this.createCompetitorTable(result, labels),
                        this.createHeading(labels.keyRisks),
                        new Paragraph({
                            children: [new TextRun(result.riskAssessment)],
                        }),
                        new Paragraph({ text: `${labels.keyRelationships}:`, heading: HeadingLevel.HEADING_4 }),
                        ...result.relationships.map(r => new Paragraph({
                            text: `- ${r.entity} (${r.type}): ${r.details}`,
                            bullet: { level: 0 }
                        })),
                    ],
                }],
        });
        const buffer = await Packer.toBuffer(doc);
        fs.writeFileSync(outputPath, buffer);
    }
    createHeading(text) {
        return new Paragraph({
            text: text,
            heading: HeadingLevel.HEADING_1,
            spacing: { before: 200, after: 100 },
        });
    }
    createCompetitorTable(result, labels) {
        return new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
                new TableRow({
                    children: [
                        new TableCell({ children: [new Paragraph(labels.company)] }),
                        new TableCell({ children: [new Paragraph(labels.revGrowth)] }),
                        new TableCell({ children: [new Paragraph(labels.opMargin)] }),
                    ],
                }),
                ...result.competitors.map(c => new TableRow({
                    children: [
                        new TableCell({ children: [new Paragraph(c.name)] }),
                        new TableCell({ children: [new Paragraph(`${(c.revenueGrowth * 100).toFixed(1)}%`)] }),
                        new TableCell({ children: [new Paragraph(`${(c.operatingMargin * 100).toFixed(1)}%`)] }),
                    ],
                })),
            ],
        });
    }
    getLabels(language) {
        if (language === 'pt') {
            return {
                investmentMemo: 'Memorando de Investimento',
                date: 'Data',
                executiveSummary: 'Resumo Executivo',
                recommendation: 'Recomendação',
                buyRecommendation: 'COMPRA baseada em forte crescimento e expansão de margem',
                businessOverview: 'Visão Geral do Negócio',
                segmentPerformance: 'Performance por Segmento',
                growth: 'Crescimento',
                financialPerformance: 'Performance Financeira',
                competitorAnalysis: 'Análise de Competidores',
                keyRisks: 'Principais Riscos & Relacionamentos',
                keyRelationships: 'Principais Relacionamentos',
                company: 'Empresa',
                revGrowth: 'Cresc. Receita',
                opMargin: 'Margem Op.'
            };
        }
        return {
            investmentMemo: 'Investment Memo',
            date: 'Date',
            executiveSummary: 'Executive Summary',
            recommendation: 'Recommendation',
            buyRecommendation: 'BUY based on strong cloud growth and margin expansion',
            businessOverview: 'Business Overview',
            segmentPerformance: 'Segment Performance',
            growth: 'Growth',
            financialPerformance: 'Financial Performance',
            competitorAnalysis: 'Competitor Analysis',
            keyRisks: 'Key Risks & Relationships',
            keyRelationships: 'Key Relationships',
            company: 'Company',
            revGrowth: 'Rev Growth',
            opMargin: 'Op Margin'
        };
    }
}
