export class LanguageDetector {
    // Portuguese-specific words and patterns
    static PT_KEYWORDS = [
        'qual', 'quais', 'mostre', 'execute', 'carregue', 'importe', 'dados',
        'consolidação', 'orçamento', 'receita', 'despesas', 'janeiro', 'fevereiro',
        'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro',
        'novembro', 'dezembro', 'dimensões', 'membros', 'entidade', 'conta',
        'período', 'cenário', 'versão', 'real', 'planejamento', 'análise',
        'relatório', 'trimestre', 'ano', 'mês', 'semana', 'dia'
    ];
    // English-specific words
    static EN_KEYWORDS = [
        'what', 'which', 'show', 'execute', 'load', 'import', 'data',
        'consolidation', 'budget', 'revenue', 'expenses', 'january', 'february',
        'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october',
        'november', 'december', 'dimensions', 'members', 'entity', 'account',
        'period', 'scenario', 'version', 'actual', 'planning', 'analysis',
        'report', 'quarter', 'year', 'month', 'week', 'day'
    ];
    static detect(text) {
        const lowerText = text.toLowerCase();
        // Count Portuguese keywords
        const ptScore = this.PT_KEYWORDS.reduce((score, keyword) => {
            return score + (lowerText.includes(keyword) ? 1 : 0);
        }, 0);
        // Count English keywords
        const enScore = this.EN_KEYWORDS.reduce((score, keyword) => {
            return score + (lowerText.includes(keyword) ? 1 : 0);
        }, 0);
        // Portuguese-specific patterns
        const hasPortugueseAccents = /[áàâãéêíóôõúç]/i.test(text);
        const hasPortugueseWords = /\b(você|está|são|para|com|por|não|sim)\b/i.test(lowerText);
        if (hasPortugueseAccents || hasPortugueseWords) {
            return 'pt';
        }
        // Return based on keyword score
        return ptScore > enScore ? 'pt' : 'en';
    }
    static getResponseMessages(lang) {
        if (lang === 'pt') {
            return {
                jobCompleted: 'Job concluído com sucesso',
                jobRunning: 'Job em execução',
                jobFailed: 'Job falhou',
                noDataFound: 'Nenhum dado encontrado',
                success: 'Sucesso',
                error: 'Erro',
                loading: 'Carregando...',
                processing: 'Processando...',
                invalidInput: 'Entrada inválida',
                notFound: 'Não encontrado',
                memoGenerated: 'Memorando de investimento gerado com sucesso',
                insufficientData: 'Dados financeiros insuficientes para análise'
            };
        }
        return {
            jobCompleted: 'Job completed successfully',
            jobRunning: 'Job is running',
            jobFailed: 'Job failed',
            noDataFound: 'No data found',
            success: 'Success',
            error: 'Error',
            loading: 'Loading...',
            processing: 'Processing...',
            invalidInput: 'Invalid input',
            notFound: 'Not found',
            memoGenerated: 'Investment memo generated successfully',
            insufficientData: 'Insufficient financial data for analysis'
        };
    }
}
