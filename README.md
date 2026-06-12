# Dashboard Logístico

Dashboard funcional desenvolvido em HTML, CSS e JavaScript para monitoramento de entregas atrasadas.

## Lógica utilizada

Uma entrega é considerada atrasada quando `dias_reais > prazo_dias`.

O atraso em dias é calculado assim:

```js
atraso = Math.max(diasReais - prazo, 0)
```

O dashboard apresenta:

- indicadores gerais de entregas;
- percentual de entregas atrasadas;
- média de atraso;
- maior atraso identificado;
- comparação entre transportadoras;
- análise por região com valores de atraso acumulado;
- ranking das entregas mais críticas com destaque no maior atraso;
- filtros por transportadora, região e status;
- tabela com destaque visual de prioridade e ordenação por clique nos cabeçalhos;
- alertas automáticos com recomendações de ação.

## Como publicar

### Netlify
Arraste a pasta do projeto para o painel do Netlify.

### Vercel
Importe a pasta como projeto estático. Não é necessário configurar backend.
