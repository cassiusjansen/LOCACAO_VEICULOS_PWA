// ============================================================================
// Literal Legal Text — Cláusulas 1 a 23 + Declarações dos Anexos + Listas de Vistoria
// ZERO dados reais da empresa/titular dos arquivos .docx
// ============================================================================
import { escapeHtml } from '../utils.js';

export const VISTORIA_DOCS_ITEMS = [
  { key: 'crlv', label: 'CRLV vigente (impresso ou digital)' },
  { key: 'manual', label: 'Manual e livrete de revisões' },
  { key: 'apolice', label: 'Apólice do seguro e assistência' },
  { key: 'chavePrincipal', label: 'Chave principal' },
  { key: 'chaveReserva', label: 'Chave reserva' },
  { key: 'estepe', label: 'Estepe' },
  { key: 'macacoChaveRoda', label: 'Macaco e chave de roda' },
  { key: 'triangulo', label: 'Triângulo de sinalização' },
  { key: 'extintor', label: 'Extintor (se houver)' },
  { key: 'segredoRoda', label: 'Chave ou segredo da roda' },
  { key: 'tapetes', label: 'Tapetes', hasQty: true },
  { key: 'tampao', label: 'Tampão do porta-malas' },
  { key: 'antenaCalotas', label: 'Antena, calotas e frisos' },
  { key: 'multimidia', label: 'Multimídia ou rádio' },
  { key: 'suporteCarregador', label: 'Suporte ou carregador de celular' },
  { key: 'tagPedagio', label: 'Tag de pedágio' }
];

export const VISTORIA_EXTERNA_ITEMS = [
  'Para-choque dianteiro',
  'Capô',
  'Grade e emblemas',
  'Para-lama dianteiro esquerdo',
  'Porta dianteira esquerda',
  'Porta traseira esquerda',
  'Lateral traseira esquerda',
  'Tampa traseira',
  'Para-choque traseiro',
  'Lateral traseira direita',
  'Porta traseira direita',
  'Porta dianteira direita',
  'Para-lama dianteiro direito',
  'Teto',
  'Colunas e caixas de ar',
  'Retrovisor esquerdo',
  'Retrovisor direito',
  'Para-brisa',
  'Vidro traseiro',
  'Vidros laterais',
  'Faróis e faróis de neblina',
  'Lanternas, setas, freio e ré',
  'Placas dianteira e traseira',
  'Maçanetas e fechaduras'
];

export const VISTORIA_INTERIOR_ITEMS = [
  'Bancos dianteiros',
  'Banco traseiro',
  'Forros de porta e de teto',
  'Painel, console e porta-luvas',
  'Volante, câmbio e pedais',
  'Cintos de segurança (todos)',
  'Ar-condicionado e ventilação',
  'Vidros, travas e retrovisores elétricos',
  'Buzina e limpadores',
  'Luzes internas e do painel',
  'Porta-malas',
  'Limpeza e odor'
];

export const VISTORIA_MECANICA_ITEMS = [
  'Nível de óleo do motor',
  'Líquido de arrefecimento',
  'Fluido de freio e de direção',
  'Água do limpador',
  'Bateria e partida',
  'Vazamentos sob o veículo',
  'Freio de serviço e de estacionamento',
  'Embreagem, câmbio e direção',
  'Suspensão e ruídos',
  'Airbags (luz do painel apagada)',
  'Alarme e travamento'
];

export const VISTORIA_MIDIA_ITEMS = [
  'Frente, traseira e duas laterais',
  'Quatro cantos em diagonal',
  'Teto e para-brisa',
  'Cada pneu com o sulco visível, e estepe',
  'Painel ligado: quilometragem, combustível e alertas',
  'Bancos dianteiros, traseiro e forros',
  'Porta-malas, ferramentas e estepe',
  'Compartimento do motor',
  'Gravação do chassi nos vidros e placas',
  'Aproximação de cada avaria anotada',
  'Locatária ou condutor ao lado do veículo, com a placa visível',
  'Vídeo contínuo (externo, interno e painel)'
];

export const CODIGOS_AVARIA = [
  { code: 'R', label: 'R — Risco' },
  { code: 'A', label: 'A — Amassado' },
  { code: 'T', label: 'T — Trinca' },
  { code: 'Q', label: 'Q — Quebrado' },
  { code: 'F', label: 'F — Falta' },
  { code: 'M', label: 'M — Mancha, rasgo ou queimadura' }
];

export function renderClausulasHTML({
  idadeMinima = '____',
  tempoCnhAnos = '____',
  prazoManutencaoDias = '____',
  municipioDevolucao = '________________',
  foro = '________________'
}) {
  const idade = escapeHtml((idadeMinima ?? '') !== '' ? idadeMinima : '____');
  const cnhAnos = escapeHtml((tempoCnhAnos ?? '') !== '' ? tempoCnhAnos : '____');
  const diasManut = escapeHtml((prazoManutencaoDias ?? '') !== '' ? prazoManutencaoDias : '____');
  const mun = escapeHtml(municipioDevolucao || '________________');
  const com = escapeHtml(foro || '________________');

  return `
    <p>As partes qualificadas no quadro-resumo celebram o presente contrato, regido pelos arts. 565 a 578 do Código Civil (Lei nº 10.406/2002), pela legislação aplicável e pelas cláusulas seguintes.</p>

    <h3>Cláusula 1: definições</h3>
    <p>1.1. Para os fins deste instrumento, considera-se:</p>
    <p style="padding-left:14pt;">a) veículo: cada automóvel, utilitário ou outro veículo automotor identificado no Anexo I, com seus acessórios, equipamentos, chaves e documentos;</p>
    <p style="padding-left:14pt;">b) condutor autorizado: pessoa física habilitada, indicada no Anexo III e previamente aceita pela Locadora;</p>
    <p style="padding-left:14pt;">c) sinistro: colisão, capotamento, incêndio, furto, roubo, alagamento, dano da natureza ou qualquer evento que cause perda ou dano ao veículo ou a terceiros;</p>
    <p style="padding-left:14pt;">d) avaria: dano ao veículo que não decorra do desgaste natural do uso regular;</p>
    <p style="padding-left:14pt;">e) perda total: situação em que o custo de reparo atinge 75% (setenta e cinco por cento) ou mais do valor de mercado do veículo, ou assim é declarada pela seguradora;</p>
    <p style="padding-left:14pt;">f) valor de mercado: 100% (cem por cento) do preço do veículo indicado na tabela FIPE vigente na data do evento, adotada como padrão, ou, se extinta ou se nela não constar o veículo, a média de três avaliações idôneas, acrescido, em ambos os casos, do valor dos acessórios e adaptações da Locadora nela não computados;</p>
    <p style="padding-left:14pt;">g) participação obrigatória: quantia a cargo da Locatária em cada sinistro, indicada no Anexo I, correspondente à franquia securitária ou à coparticipação da proteção contratada;</p>
    <p style="padding-left:14pt;">h) diária proporcional: o aluguel periódico do veículo, indicado no Anexo I, dividido por 1 (um), 7 (sete) ou 30 (trinta), conforme a periodicidade seja diária, semanal ou mensal;</p>
    <p style="padding-left:14pt;">i) aluguel mensal: o equivalente a 30 (trinta) diárias proporcionais.</p>

    <h3>Cláusula 2: objeto e natureza do contrato</h3>
    <p>2.1. A Locadora cede à Locatária, em caráter temporário e mediante aluguel, o uso e o gozo dos veículos descritos no Anexo I, sem fornecimento de condutor, combustível ou qualquer mão de obra.</p>
    <p>2.2. Novos veículos poderão ser incluídos, substituídos ou excluídos por aditivo ou por novo Anexo I assinado pelas partes e pelo fiador, quando houver, aplicando-se a cada um deles todas as disposições deste contrato.</p>
    <p>2.3. A Locadora declara ser proprietária dos veículos ou estar expressamente autorizada, pelo proprietário, arrendador ou credor fiduciário, a locá-los. A locação não transfere à Locatária a propriedade nem lhe confere opção de compra.</p>
    <p>2.4. Este contrato não cria sociedade, mandato, representação, vínculo de emprego ou responsabilidade da Locadora pela atividade econômica da Locatária. Empregados, prepostos e contratados da Locatária, inclusive condutores, não mantêm relação de trabalho com a Locadora. A Locatária assumirá a defesa e ressarcirá integralmente qualquer valor que a Locadora venha a suportar em demanda trabalhista, previdenciária ou fiscal por eles ou em razão deles proposta.</p>

    <h3>Cláusula 3: prazo e prorrogação</h3>
    <p>3.1. A locação vigorará pelo prazo indicado no quadro-resumo, contado, para cada veículo, da data de assinatura do respectivo termo de entrega (Anexo II).</p>
    <p class="clause-bold">3.2. A prorrogação dependerá de aditivo escrito. A permanência do veículo com a Locatária após o termo final, ainda que sem notificação imediata e mesmo que haja recebimento de valores, não significará concordância da Locadora nem prorrogação tácita, ficando desde já manifestada a oposição de que trata o art. 574 do Código Civil.</p>
    <p>3.3. Findo o prazo, a Locadora notificará a Locatária para restituir o veículo. Valores recebidos depois disso serão imputados ao débito pelo período de uso, sem renovar o contrato.</p>

    <h3>Cláusula 4: entrega e vistoria</h3>
    <p>4.1. Cada veículo será entregue mediante termo de entrega e vistoria (Anexo II), com registro de quilometragem, nível de combustível, estado de lataria, pintura, vidros, pneus e interior, acessórios e documentos, acompanhado de fotografias ou vídeo datados, que integram o contrato.</p>
    <p>4.2. Ao assinar o termo sem ressalvas, a Locatária reconhece ter recebido o veículo limpo, revisado e em condições de uso. Vícios ocultos deverão ser comunicados por escrito tão logo constatados, abstendo-se a Locatária de utilizar o veículo se houver risco à segurança.</p>
    <p>4.3. A retirada exigirá a apresentação de documento de identidade, Carteira Nacional de Habilitação válida e compatível, comprovante de endereço recente e, para pessoa jurídica, atos constitutivos e comprovação dos poderes do representante. Para transporte de passageiros por aplicativo, serão exigidos também habilitação com a anotação de exercício de atividade remunerada, certidão negativa de antecedentes criminais, comprovante de cadastro na plataforma e de inscrição como contribuinte individual no INSS.</p>
    <p>4.4. A Locadora poderá recusar a entrega, sem penalidade, diante de documentação irregular, informação falsa, restrição de crédito relevante, ausência de caução ou de garantia, restituindo o que houver recebido antecipadamente.</p>

    <h3>Cláusula 5: condutores autorizados</h3>
    <p>5.1. Somente poderão dirigir os veículos os condutores relacionados no Anexo III, com idade mínima de ${idade} anos e habilitação definitiva há pelo menos ${cnhAnos} ano(s), na categoria exigida para o veículo.</p>
    <p>5.2. A inclusão ou substituição de condutor depende de pedido escrito e de aceite da Locadora.</p>
    <p>5.3. A Locatária fiscalizará a validade das habilitações e eventual suspensão ou cassação, comunicando à Locadora, em 24 (vinte e quatro) horas, qualquer impedimento. Entregar o veículo a pessoa não habilitada ou sem condições de dirigir constitui falta grave, sem prejuízo das sanções administrativas e penais previstas no Código de Trânsito Brasileiro.</p>
    <p>5.4. A Locatária responde pelos atos e omissões de qualquer pessoa que utilize o veículo, autorizada ou não.</p>

    <h3>Cláusula 6: uso do veículo e condutas vedadas</h3>
    <p>6.1. A Locatária usará o veículo conforme sua destinação, o manual do fabricante e a legislação, tratando-o com o cuidado que teria se fosse seu (art. 569, I, do Código Civil), e o guardará, quando não estiver em uso, em local seguro, preferencialmente fechado ou de acesso controlado.</p>
    <p class="clause-bold">6.2. É vedado à Locatária:</p>
    <p class="clause-bold" style="padding-left:14pt;">a) sublocar, emprestar, ceder, vender, dar em garantia, penhorar ou transferir a posse do veículo a qualquer título;</p>
    <p class="clause-bold" style="padding-left:14pt;">b) utilizar o veículo em transporte clandestino ou irregular de passageiros ou cargas, ou como táxi, transporte escolar, fretamento, autoescola ou ambulância;</p>
    <p class="clause-bold" style="padding-left:14pt;">c) circular fora da área indicada no quadro-resumo ou sair do território nacional;</p>
    <p class="clause-bold" style="padding-left:14pt;">d) dirigir sob efeito de álcool ou de substância psicoativa;</p>
    <p class="clause-bold" style="padding-left:14pt;">e) participar de corridas, competições, testes ou treinamento de motoristas;</p>
    <p class="clause-bold" style="padding-left:14pt;">f) trafegar em praias, dunas, trilhas, áreas alagadas ou vias sem condições de tráfego;</p>
    <p class="clause-bold" style="padding-left:14pt;">g) exceder a lotação ou a capacidade de carga, rebocar outros veículos ou transportar produtos inflamáveis, explosivos, tóxicos ou ilícitos;</p>
    <p class="clause-bold" style="padding-left:14pt;">h) instalar ou retirar equipamentos, acessórios, adesivos, kit de gás natural ou promover qualquer alteração de características;</p>
    <p class="clause-bold" style="padding-left:14pt;">i) abrir, adulterar ou desligar hodômetro, rastreador, bloqueador, câmera, tacógrafo ou qualquer sistema do veículo;</p>
    <p class="clause-bold" style="padding-left:14pt;">j) utilizar o veículo para a prática de ato ilícito.</p>
    <p class="clause-bold">As condutas das alíneas a, c, e e h poderão ser admitidas mediante autorização prévia e escrita da Locadora, observada a lei.</p>
    <p>6.3. A Locadora autoriza o uso do veículo para o trabalho da Locatária e dos condutores autorizados, inclusive no transporte remunerado privado de passageiros por aplicativos e na entrega de mercadorias, respeitadas a capacidade do veículo, a legislação e este contrato.</p>
    <p class="clause-bold">6.4. A violação de qualquer vedação autoriza a rescisão imediata e a exigência de devolução do veículo, observadas as cláusulas 15.3 e 16, com a multa cabível na forma da cláusula 17.6, além de afastar os benefícios do seguro ou da proteção na medida em que a conduta provoque a negativa de cobertura ou agrave o risco (arts. 569 e 570 do Código Civil).</p>
    <p class="clause-bold">6.5. Cabe exclusivamente à Locatária, por sua conta, obter e manter os cadastros, licenças, vistorias, tributos e demais requisitos da atividade, inclusive os da regulamentação municipal e, no transporte de passageiros por aplicativo, os dos arts. 11-A e 11-B da Lei nº 12.587/2012. O exercício irregular da atividade é falta grave e torna a Locatária responsável por multas, apreensão e demais prejuízos.</p>
    <p class="clause-bold">6.6. A conta na plataforma é pessoal, e o veículo não poderá ser repassado a outro motorista, ainda que em revezamento, sem inclusão prévia no Anexo III. Bloqueio, suspensão ou descredenciamento em plataforma, queda de demanda ou de ganhos e restrições à atividade não suspendem nem reduzem o aluguel.</p>
    <p>6.7. A Locadora não participa da atividade, não dirige o trabalho, não fixa horários ou metas e não recebe parcela dos ganhos. A remuneração devida a ela é exclusivamente o aluguel e os encargos deste contrato.</p>
    <p>6.8. A Locadora fornecerá, quando solicitado e estando a Locatária adimplente, declaração ou autorização exigida pela plataforma ou pelo poder público para o uso do veículo.</p>

    <h3>Cláusula 7: manutenção, conservação e quilometragem</h3>
    <p>7.1. Cabem à Locadora as revisões programadas e os reparos decorrentes do desgaste natural, em oficina por ela indicada. A Locatária deverá apresentar o veículo na data ou quilometragem previstas, ou quando houver alerta que indique a necessidade do serviço, respeitada a antecedência de agendamento.</p>
    <p>7.2. Correm por conta da Locatária: combustível, lavagem, estacionamento, pedágios, calibragem, verificação diária dos níveis de óleo e líquido de arrefecimento, reparo de furos em pneus, perda de chaves ou documentos e todo dano decorrente de mau uso, negligência, combustível inadequado ou continuidade de uso apesar de alerta no painel.</p>
    <p>7.3. A Locatária não poderá efetuar ou contratar reparos sem autorização escrita. Despesas não autorizadas não serão reembolsadas.</p>
    <p>7.4. A não apresentação do veículo para revisão ou recall, após convocação, torna a Locatária responsável pela perda de garantia de fábrica, pelos danos daí resultantes e por eventual impedimento ao licenciamento.</p>
    <p>7.5. A Locadora poderá vistoriar o veículo a qualquer tempo, mediante aviso com 48 (quarenta e oito) horas de antecedência, e a Locatária informará a quilometragem sempre que solicitada, com fotografia do hodômetro.</p>
    <p>7.6. A quilometragem excedente à franquia será apurada mensalmente e cobrada pelo valor do quadro-resumo. Saldo não utilizado não se acumula nem gera crédito.</p>
    <p class="clause-bold">7.7. A paralisação para manutenção por culpa da Locatária não suspende o aluguel. Se a paralisação decorrer de causa não imputável à Locatária e superar ${diasManut} dias úteis, a Locadora fornecerá veículo equivalente ou abaterá o aluguel proporcional aos dias excedentes, sem outra indenização.</p>

    <h3>Cláusula 8: aluguel, encargos e reajuste</h3>
    <p>8.1. A Locatária pagará o aluguel no valor, na periodicidade e no vencimento fixados no quadro-resumo, discriminado por veículo no Anexo I, independentemente de aviso ou de recebimento de boleto.</p>
    <p>8.2. Ressalvado o disposto na cláusula 12.6, o aluguel é devido da entrega até a efetiva restituição do veículo, com suas chaves e documentos, formalizada no termo de devolução. Períodos incompletos serão calculados pela diária proporcional.</p>
    <p class="clause-bold">8.3. A falta de utilização do veículo por motivo não imputável à Locadora, inclusive doença, falta de trabalho ou fato ligado à atividade exercida pela Locatária, não reduz nem suspende o aluguel, ressalvados o art. 567 do Código Civil e as cláusulas 7.7 e 12.6.</p>
    <p>8.4. Os valores serão reajustados a cada 12 (doze) meses pela variação acumulada do IPCA/IBGE ou, em sua falta, pelo índice que o substituir. Variação negativa não reduzirá o valor nominal.</p>
    <p>8.5. Reembolsos de despesas de responsabilidade da Locatária serão cobrados mediante demonstrativo e comprovante, acrescidos da taxa de administração do quadro-resumo, e vencerão em 5 (cinco) dias do envio.</p>
    <p>8.6. A Locatária poderá contestar cobrança, de forma fundamentada, até o respectivo vencimento. A contestação não suspende o pagamento da parcela incontroversa e o silêncio não impede a correção posterior de erro comprovado.</p>
    <p class="clause-bold">8.7. É vedado à Locatária compensar ou reter aluguéis sem concordância escrita da Locadora ou decisão judicial.</p>
    <p>8.8. A criação, majoração, redução ou extinção de tributos incidentes sobre a locação, inclusive em razão da Emenda Constitucional nº 132/2023 e da Lei Complementar nº 214/2025, autorizará a revisão proporcional do preço, mediante demonstração do impacto. Não concordando com o aumento, a Locatária poderá encerrar a locação, sem multa, mediante aviso escrito, com efeito em 30 (trinta) dias.</p>

    <h3>Cláusula 9: atraso no pagamento</h3>
    <p class="clause-bold">9.1. O não pagamento no vencimento constitui a Locatária em mora de pleno direito (art. 397 do Código Civil) e sujeita o débito a multa de 2% (dois por cento), juros de 1% (um por cento) ao mês, calculados por dia, e correção pelo IPCA/IBGE.</p>
    <p class="clause-bold">9.2. Havendo cobrança por advogado, serão devidos honorários de 10% (dez por cento) na fase extrajudicial. Na fase judicial, os honorários serão os fixados pelo juízo, além das custas e despesas.</p>
    <p class="clause-bold">9.3. Persistindo o atraso por mais de 5 (cinco) dias após notificação, a Locadora poderá, isolada ou cumulativamente: suspender serviços acessórios e a entrega de novos veículos; compensar o débito com a caução; levar o título a protesto e comunicar o débito aos órgãos de proteção ao crédito, observadas as notificações legais; rescindir o contrato e exigir a devolução dos veículos.</p>
    <p>9.4. Nas relações de consumo, quantias que a Locadora deva restituir, se pagas com atraso, sofrerão os mesmos encargos da cláusula 9.1 e, havendo cobrança por advogado, os honorários da cláusula 9.2.</p>

    <h3>Cláusula 10: caução</h3>
    <p>10.1. A Locatária entregará à Locadora, em garantia, a caução indicada no quadro-resumo, que não rende juros e não limita sua responsabilidade.</p>
    <p>10.2. A Locadora poderá utilizá-la para quitar aluguéis, multas, participações, avarias, combustível, quilometragem e demais débitos, informando a Locatária. A quantia utilizada deverá ser recomposta em 5 (cinco) dias.</p>
    <p class="clause-bold">10.3. O saldo será restituído em até 60 (sessenta) dias da devolução de todos os veículos, prazo destinado à chegada de autuações, pedágios e orçamentos. Débitos conhecidos posteriormente continuam exigíveis.</p>

    <h3>Cláusula 11: seguro e proteção veicular</h3>
    <p>11.1. Cada veículo circulará com seguro ou proteção veicular contratado pela parte indicada no quadro-resumo, abrangendo, no mínimo, colisão, incêndio, furto, roubo e responsabilidade civil facultativa por danos materiais, corporais e morais a terceiros, nos limites do Anexo I. A cobertura do casco será contratada na modalidade de valor de mercado referenciado, com fator de ajuste de 100% (cem por cento) da tabela FIPE. A parte responsável comprovará o pagamento do prêmio ou da contribuição.</p>
    <p class="clause-bold">11.1.1. A apólice ou o regulamento de proteção declarará expressamente o uso para trabalho, inclusive transporte por aplicativo. No transporte de passageiros, é obrigatório o seguro de acidentes pessoais a passageiros (APP), a cargo da Locatária salvo indicação diversa no Anexo I, além do seguro obrigatório que a lei exigir. Quem contratar a cobertura responde pela declaração correta do uso.</p>
    <p>11.2. Se a contratação couber à Locatária, a apólice indicará a Locadora como beneficiária quanto ao casco, será apresentada antes da entrega e mantida até a devolução. A Locadora poderá, na omissão, contratar o seguro e cobrar o prêmio, ou reter o veículo ainda não entregue.</p>
    <p class="clause-bold">11.3. A Locatária arcará com a participação obrigatória em cada sinistro e, quando o evento ou a recusa de cobertura decorrer de conduta sua ou de condutor, também com os valores não cobertos, excedentes aos limites ou recusados.</p>
    <p>11.4. A Locatária declara conhecer as condições gerais da apólice ou do regulamento, que lhe serão entregues, e obriga-se a cumprir seus prazos e exigências.</p>
    <p>11.5. A eventual contratação de proteção por associação de proteção veicular será informada de modo expresso no Anexo I, com ciência de que não se confunde automaticamente com seguro emitido por sociedade seguradora.</p>

    <h3>Cláusula 12: sinistros, furto, roubo e avarias</h3>
    <p>12.1. Ocorrido o sinistro, a Locatária deverá:</p>
    <p style="padding-left:14pt;">a) avisar a Locadora imediatamente e, no máximo, em 2 (duas) horas nos casos de furto ou roubo, salvo impossibilidade comprovada, e acionar a autoridade policial;</p>
    <p style="padding-left:14pt;">b) entregar, em até 48 (quarenta e oito) horas, boletim de ocorrência, relato escrito, fotografias, cópia da habilitação do condutor, dados dos envolvidos e testemunhas;</p>
    <p style="padding-left:14pt;">c) devolver as chaves e os documentos que estiverem em seu poder;</p>
    <p style="padding-left:14pt;">d) não firmar acordo, assumir culpa, receber valores ou autorizar reparo sem anuência escrita da Locadora;</p>
    <p style="padding-left:14pt;">e) cooperar com a regulação do sinistro e com a defesa judicial ou administrativa.</p>
    <p class="clause-bold">12.2. A Locatária responde integralmente pela perda ou dano ao veículo, sem limitação à participação obrigatória, quando as circunstâncias a seguir causarem ou agravarem o dano, ou prejudicarem a cobertura: condutor não autorizado ou não habilitado; embriaguez ou uso de substância psicoativa; dolo ou culpa grave; violação da cláusula 6; furto ou roubo com chave ou documento deixado no veículo ou não devolvido; fraude ou declaração falsa; descumprimento dos prazos ou deveres desta cláusula que prejudique a cobertura ou a recuperação do bem.</p>
    <p class="clause-bold">12.3. Nas demais hipóteses de dano, perda total, furto ou roubo, a Locatária pagará a participação obrigatória e, se o evento for imputável a ela ou a condutor, também os valores não cobertos. Faltando o seguro por omissão da Locadora, a Locatária pagará, se o dano lhe for imputável, no máximo a participação indicada no Anexo I. Faltando por omissão da Locatária, ela suportará todo o prejuízo.</p>
    <p class="clause-bold">12.4. Ressalvada a falta de seguro por omissão da Locadora (cláusula 12.3), não havendo cobertura e sendo o dano imputável à Locatária, ela pagará o custo do reparo, demonstrado por orçamento ou nota fiscal, ou, em caso de perda total ou não recuperação, 100% (cem por cento) do valor de mercado do veículo, apurado pela tabela FIPE na forma da cláusula 1.1, f, e corrigido pelo IPCA/IBGE desde a data do evento até o pagamento, deduzido o que a Locadora efetivamente receber de seguradora, terceiro ou venda do salvado.</p>
    <p class="clause-bold">12.5. Em sinistro imputável à Locatária, serão devidos lucros cessantes equivalentes às diárias proporcionais durante a paralisação, limitados a 60 (sessenta) dias, vedada a cobrança simultânea de aluguel e lucros cessantes sobre o mesmo período.</p>
    <p class="clause-bold">12.6. Na perda total, furto ou roubo sem culpa da Locatária, a locação do veículo atingido se encerra na data do evento, sem multa. Havendo culpa da Locatária, encerra-se no recebimento da indenização ou no pagamento do valor devido, ou em 30 (trinta) dias da comunicação, o que ocorrer primeiro. A Locadora não está obrigada a fornecer veículo substituto, salvo ajuste no Anexo I.</p>
    <p class="clause-bold">12.7. A Locadora não responde por objetos, valores ou mercadorias deixados ou transportados no veículo, ressalvados defeito do serviço ou culpa sua.</p>

    <h3>Cláusula 13: infrações de trânsito e demais cobranças</h3>
    <p>13.1. A Locatária responde pelas multas de trânsito, inclusive de rodízio e de zonas de restrição, pelas taxas de remoção e estadia e pelos pedágios, inclusive eletrônicos, gerados enquanto o veículo estiver em sua posse, ainda que a notificação chegue depois do término do contrato.</p>
    <p>13.2. Recebida a notificação de autuação, a Locadora a encaminhará à Locatária, que devolverá, em até 5 (cinco) dias e sempre antes do prazo do órgão autuador, o formulário de indicação assinado pelo condutor infrator, com cópia da habilitação (art. 257, § 7º, do Código de Trânsito Brasileiro).</p>
    <p>13.3. A Locatária autoriza a Locadora a apresentar este contrato, o termo de entrega e os Anexos III e III-A aos órgãos de trânsito para identificação do condutor e, com o aceite deste, a registrá-lo como principal condutor, obrigando-se a praticar os atos necessários nos sistemas oficiais. O Anexo III-A será assinado para cada condutor e veículo antes da entrega.</p>
    <p>13.3.1. Nas locações com prazo igual ou superior a 180 (cento e oitenta) dias, a Locatária praticará, se a Locadora assim requerer, os atos necessários ao seu registro como possuidora no órgão executivo de trânsito.</p>
    <p class="clause-bold">13.4. A omissão ou o atraso na indicação transfere à Locatária o pagamento da multa originária, da multa adicional por não identificação (art. 257, § 8º, do Código de Trânsito Brasileiro, quando aplicável) e dos demais prejuízos.</p>
    <p class="clause-bold">13.5. O reembolso das multas e cobranças pagas pela Locadora vencerá em 5 (cinco) dias do envio do demonstrativo, acrescido da taxa de administração do quadro-resumo. A apresentação de defesa ou recurso, a cargo e custo da Locatária, não suspende o reembolso de multa que a Locadora precise pagar; deferido o recurso e restituído o valor, a Locadora o repassará.</p>
    <p class="clause-bold">13.6. A Locatária ressarcirá os prejuízos decorrentes de apreensão ou remoção do veículo por fato imputável a ela ou a condutor, caso em que o aluguel não se suspende.</p>

    <h3>Cláusula 14: responsabilidade civil perante terceiros</h3>
    <p class="clause-bold">14.1. Com a entrega, a Locatária assume a posse direta, a guarda e a condução do veículo, respondendo pelos danos materiais, corporais, morais e estéticos causados a passageiros, terceiros e ao meio ambiente.</p>
    <p class="clause-bold">14.2. As partes conhecem o enunciado da Súmula 492 do Supremo Tribunal Federal, pelo qual a locadora responde solidariamente com o locatário pelos danos por este causados a terceiro no uso do carro locado. Entre os contratantes, a Locatária e o fiador suportarão integralmente a obrigação e ressarcirão a Locadora, em regresso, de tudo o que esta despender, inclusive indenizações, pensões, acordos, custas, honorários e valores bloqueados, em até 10 (dez) dias da comunicação, salvo se o dano decorrer de defeito preexistente ou de culpa exclusiva da Locadora.</p>
    <p>14.3. A Locadora poderá promover o chamamento ao processo ou a denunciação da lide (arts. 130 e 125 do Código de Processo Civil, respectivamente), quando admitidos, sem prejuízo da ação autônoma de regresso, e a Locatária se obriga a ingressar no feito e a assumir a defesa.</p>
    <p class="clause-bold">14.4. A existência de seguro não limita a responsabilidade da Locatária pelo que exceder a cobertura.</p>

    <h3>Cláusula 15: rastreamento, telemetria e bloqueio</h3>
    <p class="clause-bold">15.1. A Locatária declara ciência de que os veículos podem possuir rastreador, telemetria e bloqueador, destinados à proteção do patrimônio, à apuração de quilometragem, à prevenção de fraude e à recuperação do bem, e se obriga a informar os condutores e colher a ciência deles no Anexo III.</p>
    <p class="clause-bold">15.2. O bloqueio de nova partida limita-se aos casos de furto, roubo, desvio apoiado em indícios documentados ou não devolução após o termo final ou a rescisão. Na hipótese de não devolução, dependerá sempre de notificação prévia com prazo mínimo de 48 (quarenta e oito) horas. O simples atraso de pagamento, sem rescisão, não autoriza o bloqueio. O acionamento ocorrerá somente com o veículo parado, em condições que não exponham pessoas a risco, sendo proibido o bloqueio em movimento.</p>
    <p>15.3. O bloqueio não suspende o aluguel devido nem autoriza retomada com violência, ameaça ou ingresso em local privado sem permissão; resistida a devolução, a Locadora recorrerá à via judicial.</p>
    <p>15.4. Desligar, remover ou obstruir os equipamentos é falta grave, que autoriza a rescisão e a cobrança dos danos.</p>
    <p class="clause-bold">15.5. Falhas de sinal ou de equipamento causadas por fatores externos não geram responsabilidade da Locadora por localização ou recuperação do veículo, ressalvados dolo, culpa ou defeito do serviço.</p>

    <h3>Cláusula 16: devolução do veículo</h3>
    <p>16.1. No termo final ou na rescisão, a Locatária devolverá o veículo no endereço da Locadora ou no local por ela indicado no Município de ${mun}, limpo, com o mesmo nível de combustível, chaves, documentos e acessórios, no estado em que o recebeu, ressalvado o desgaste natural (art. 569, IV, do Código Civil).</p>
    <p>16.2. A vistoria de devolução será registrada no Anexo IV, com fotografias. Se a Locatária não comparecer ou se recusar a assinar, a vistoria será feita com duas testemunhas e o laudo lhe será enviado, assegurados 3 (três) dias úteis para impugnação fundamentada.</p>
    <p>16.3. A devolução fora do horário comercial ou sem conferência não encerra a responsabilidade da Locatária antes da vistoria, a ser realizada no primeiro dia útil seguinte.</p>
    <p class="clause-bold">16.4. Notificada a Locatária e não restituído o veículo, ela pagará, enquanto o mantiver em seu poder e em substituição ao aluguel ordinário, a diária indicada no quadro-resumo ou na notificação, limitada ao dobro da diária proporcional vigente (art. 575 do Código Civil), e responderá pelos danos, ainda que provenientes de caso fortuito.</p>
    <p class="clause-bold">16.5. A retenção após o prazo assinalado em notificação, presentes os requisitos legais, caracteriza esbulho possessório e autoriza a reintegração de posse, com pedido liminar (arts. 558 e 560 a 564 do Código de Processo Civil), a comunicação à autoridade policial para apuração de eventual apropriação indébita (art. 168 do Código Penal) e o requerimento das restrições cabíveis.</p>
    <p class="clause-bold">16.6. Objetos deixados no veículo serão relacionados e comunicados à Locatária, que deverá retirá-los em 30 (trinta) dias. Findo o prazo, perecíveis e itens sem valor econômico poderão ser descartados, e os demais serão consignados ou entregues à autoridade competente, por conta da Locatária. Documentos serão remetidos ao titular ou ao órgão emissor, e valores ficarão à disposição.</p>
    <p class="clause-bold">16.7. Na devolução, a Locatária pagará, pelos valores do quadro-resumo e sem taxa de administração, a lavagem especial, quando a sujeira exceder a do uso regular, cada chave não restituída e cada litro de combustível faltante.</p>

    <h3>Cláusula 17: devolução antecipada e rescisão</h3>
    <p class="clause-bold">17.1. A Locatária poderá devolver o veículo antes do termo, mediante aviso escrito com 30 (trinta) dias de antecedência, pagando a multa do quadro-resumo sobre os aluguéis vincendos do período contratado, reduzida proporcionalmente quando cabível (arts. 413, 571 e 572 do Código Civil). Sem o aviso, serão devidos também os aluguéis do período correspondente, vedada a dupla cobrança sobre os mesmos dias.</p>
    <p class="clause-bold">17.2. A Locadora poderá rescindir o contrato de pleno direito, mediante simples notificação, em caso de:</p>
    <p class="clause-bold" style="padding-left:14pt;">a) atraso de qualquer valor não sanado em 5 (cinco) dias da notificação;</p>
    <p class="clause-bold" style="padding-left:14pt;">b) violação das cláusulas 5, 6 ou 15;</p>
    <p class="clause-bold" style="padding-left:14pt;">c) falsidade de informação ou documento;</p>
    <p class="clause-bold" style="padding-left:14pt;">d) insolvência, recuperação judicial ou extrajudicial, falência, encerramento de atividades ou protesto relevante da Locatária ou do fiador, na medida admitida em lei;</p>
    <p class="clause-bold" style="padding-left:14pt;">e) sinistros reiterados ou multas que revelem condução de risco;</p>
    <p class="clause-bold" style="padding-left:14pt;">f) apreensão do veículo por ato imputável à Locatária;</p>
    <p class="clause-bold" style="padding-left:14pt;">g) falta de recomposição da caução ou de substituição de garantia;</p>
    <p class="clause-bold" style="padding-left:14pt;">h) descumprimento de outra obrigação não sanado em 5 (cinco) dias da notificação.</p>
    <p>17.3. A Locatária poderá rescindir sem multa se a Locadora descumprir obrigação essencial e não a sanar em 10 (dez) dias da notificação.</p>
    <p>17.4. Prorrogado o contrato por prazo indeterminado mediante aditivo, qualquer parte poderá denunciá-lo com 30 (trinta) dias de antecedência, sem multa.</p>
    <p>17.5. A rescisão não extingue débitos, indenizações, multas ou obrigações apuradas posteriormente e relativas ao período de posse.</p>
    <p class="clause-bold">17.6. Na rescisão por culpa da Locatária, incidirá a multa da cláusula 17.1, calculada sobre os aluguéis vincendos, ou a da cláusula 18.1, prevalecendo a de maior valor, vedada a cumulação pelo mesmo fato. Não havendo rescisão, aplica-se a cláusula 18.1.</p>

    <h3>Cláusula 18: cláusula penal e indenização</h3>
    <p class="clause-bold">18.1. A infração contratual sem penalidade específica sujeita a parte infratora a multa equivalente a 1 (um) aluguel mensal do veículo envolvido, sem prejuízo da rescisão.</p>
    <p class="clause-bold">18.2. Convencionam as partes, na forma do art. 416, parágrafo único, do Código Civil, que as multas compensatórias valem como mínimo da indenização, admitida a cobrança do prejuízo excedente comprovado.</p>
    <p>18.3. Não haverá cumulação de penalidades sobre o mesmo fato com idêntica finalidade, e a pena não excederá o valor da obrigação principal.</p>
    <p class="clause-bold">18.4. A responsabilidade da Locadora perante a Locatária fica limitada aos danos diretos comprovados, até o total dos aluguéis pagos nos 12 (doze) meses anteriores, excluídos lucros cessantes e danos indiretos. A limitação não se aplica a dolo, a danos à pessoa nem às hipóteses em que a lei a proíba, em especial nas relações de consumo.</p>

    <h3>Cláusula 19: fiança e solidariedade</h3>
    <p class="clause-bold">19.1. O fiador assina este contrato como fiador e principal pagador, solidariamente responsável por todas as obrigações da Locatária, incluídos aluguéis, multas, encargos, avarias, indenizações, valor de mercado do veículo e despesas de cobrança.</p>
    <p class="clause-bold">19.2. O fiador renuncia expressamente ao benefício de ordem (arts. 827 e 828, I e II, do Código Civil). Havendo mais de um fiador, todos respondem solidariamente entre si, sem benefício de divisão (art. 829 do Código Civil).</p>
    <p class="clause-bold">19.3. A fiança perdura durante o prazo contratado e até a efetiva devolução de todos os veículos e a quitação dos débitos do período, inclusive durante a permanência indevida do bem. Prorrogações e aditivos que ampliem obrigações, prazo ou frota exigirão a assinatura do fiador para vinculá-lo quanto ao acréscimo.</p>
    <p>19.4. O fiador casado apresenta a outorga do cônjuge, exceto no regime da separação absoluta (art. 1.647, III, do Código Civil). Vivendo em união estável, colherá também a anuência do companheiro.</p>
    <p>19.5. Morte, insolvência ou perda de idoneidade do fiador obriga a Locatária a apresentar substituto ou reforço de garantia em 10 (dez) dias.</p>

    <h3>Cláusula 20: proteção de dados pessoais</h3>
    <p>20.1. A Locadora tratará os dados da Locatária, do fiador e dos condutores, inclusive documentos, imagens, dados de localização e de condução, para executar o contrato, cumprir obrigações legais, proteger o crédito e o patrimônio e exercer direitos, com fundamento no art. 7º, II, V, VI, IX e X, da Lei nº 13.709/2018.</p>
    <p>20.2. Os dados poderão ser compartilhados, no limite do necessário, com seguradoras, empresas de rastreamento, oficinas, órgãos de trânsito, autoridades, instituições de pagamento, serviços de proteção ao crédito, contadores e advogados.</p>
    <p>20.3. Os dados serão conservados pelo período do contrato e pelos prazos legais e prescricionais, com medidas de segurança proporcionais. Os titulares exercerão os direitos do art. 18 da referida lei pelo e-mail da Locadora.</p>
    <p>20.4. Incidente de segurança que possa acarretar risco ou dano relevante será comunicado na forma da lei. A Locatária informará os condutores sobre o tratamento descrito nesta cláusula.</p>

    <h3>Cláusula 21: comunicações</h3>
    <p>21.1. As notificações serão válidas quando enviadas aos endereços físicos, de e-mail ou ao WhatsApp indicados no quadro-resumo, com comprovante de envio e de entrega ou leitura, sem prejuízo da notificação por cartório ou carta com aviso de recebimento.</p>
    <p class="clause-bold">21.2. Cada parte comunicará à outra, em 5 (cinco) dias, qualquer mudança de dados. Não o fazendo, reputa-se entregue a comunicação comprovadamente enviada ao último endereço físico e ao último e-mail ou WhatsApp informados, ainda que devolvida ou não lida em razão da mudança.</p>
    <p>21.3. A citação e a intimação judiciais seguem exclusivamente a legislação processual.</p>

    <h3>Cláusula 22: disposições gerais</h3>
    <p>22.1. A Locatária não poderá ceder sua posição contratual. A Locadora poderá ceder créditos, mediante notificação (art. 290 do Código Civil).</p>
    <p class="clause-bold">22.2. A Locadora poderá substituir o veículo por outro equivalente ou superior, sem ônus para a Locatária, inclusive para aliená-lo. Não havendo substituição, a Locatária poderá resolver a locação quanto a esse veículo sem multa e será ressarcida das perdas e danos diretos comprovados (art. 571 do Código Civil), observado o art. 576 do mesmo código.</p>
    <p class="clause-bold">22.3. A Locatária renuncia ao direito de retenção e à indenização por benfeitorias ou acessórios (art. 578 do Código Civil), salvo reparo necessário previamente autorizado por escrito, que será reembolsado, e ressalvados, nas relações de consumo, os direitos relativos a benfeitorias necessárias.</p>
    <p>22.4. A tolerância não implica novação, renúncia ou alteração do pactuado.</p>
    <p>22.5. Alterações exigem aditivo escrito. A invalidez de uma disposição não atinge as demais.</p>
    <p>22.6. Este instrumento obriga herdeiros e sucessores, observado o art. 577 do Código Civil.</p>
    <p>22.7. As partes observarão as normas anticorrupção e de prevenção à lavagem de dinheiro e manterão reservadas as condições comerciais, salvo exigência legal ou necessidade de defesa de direitos.</p>
    <p>22.8. Os débitos líquidos, certos e exigíveis decorrentes deste contrato poderão ser cobrados por execução, nos termos do art. 784, III, do Código de Processo Civil. Na assinatura eletrônica, aplica-se o § 4º do mesmo artigo, dispensadas as testemunhas quando a integridade for conferida por provedor de assinatura.</p>
    <p class="clause-bold">22.9. Caracterizada relação de consumo, prevalecerão as normas da Lei nº 8.078/1990 naquilo em que forem mais favoráveis à Locatária. A Locatária declara que as cláusulas limitativas de direitos foram grafadas em negrito e lhe foram previamente apresentadas e explicadas. Rubrica específica: _______________.</p>
    <p>22.10. Integram o contrato o quadro-resumo e os Anexos I, II, III, III-A e IV. Em caso de divergência quanto a dados específicos de um veículo, prevalece o respectivo anexo.</p>
    <p>22.11. Na contratação por consumidor fora do estabelecimento da Locadora, inclusive por meio eletrônico, fica assegurado o arrependimento no prazo e na forma do art. 49 da Lei nº 8.078/1990.</p>

    <h3>Cláusula 23: foro</h3>
    <p>23.1. Fica eleito o foro da Comarca de ${com}, domicílio da Locadora, observadas as regras de organização judiciária e o art. 63 do Código de Processo Civil, ressalvado ao consumidor o direito de demandar ou ser demandado em seu domicílio, quando a lei assim assegurar.</p>
  `;
}

export const DECLARACAO_ANEXO_III =
  'Cada condutor declara: estar habilitado e apto a dirigir; conhecer as cláusulas 5, 6, 11, 12, 13 e 15 do contrato; cumprir os requisitos legais da atividade que exercer; comprometer-se a assinar a indicação de condutor infrator; estar ciente do rastreamento, da telemetria, da possibilidade de bloqueio e do tratamento de seus dados pessoais; e comunicar de imediato qualquer sinistro, autuação ou restrição em sua habilitação.';

export const DECLARACAO_ANEXO_IIIA =
  'O condutor acima identificado declara ter a posse do veículo no período indicado e ser responsável pelas infrações de trânsito cometidas na sua condução, autorizando a apresentação deste documento, com o contrato de locação, ao órgão autuador, nos termos da regulamentação do Conselho Nacional de Trânsito.';

export const DECLARACAO_ANEXO_IV =
  'A assinatura deste termo comprova a restituição, mas não importa quitação de multas, pedágios, vícios não aparentes ou débitos apurados posteriormente.';

export const DECLARACAO_VISTORIA_12 = [
  'A Locatária declara que acompanhou a vistoria, conferiu o veículo, os documentos e os acessórios, recebeu cópia desta ficha e acesso às imagens, e recebe o bem no estado aqui descrito. Na ausência de ressalva, reconhece tê-lo recebido limpo, revisado e em condições de uso, sem prejuízo da comunicação imediata de vícios ocultos (cláusula 4.2).',
  'Compromete-se a devolvê-lo no estado em que o recebeu, ressalvado o desgaste natural, servindo esta ficha e as imagens como base de comparação na vistoria de devolução (cláusula 16 e Anexo IV).'
];
