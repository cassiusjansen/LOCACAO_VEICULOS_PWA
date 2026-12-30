# Locação & Vistoria Pro (PWA Offline-First)

Aplicativo web estático (**PWA offline-first**, sem backend e sem banco externo) para emissão de **Contrato de Locação de Veículos Automotores sem Condutor** e **Ficha de Vistoria de Entrega/Devolução** em formato A4/PDF.

## Recursos
- **100% Offline:** Service Worker (`sw.js`) e `manifest.json` para instalação no celular e no computador.
- **Privacidade Local:** Nenhum dado empresarial ou pessoal fica no código-fonte. Tudo é salvo localmente no navegador (`localStorage`), com **Exportar / Restaurar JSON** para backup ou troca de dispositivo.
- **3 Temas:** Escuro, Claro e Sépia suave.
- **Fidelidade Jurídica:** Cláusulas 1 a 23 completas (com destaque em negrito nas cláusulas limitativas e campo de rubrica específica), Anexos I, II, III, III-A (gerado automaticamente para cada par condutor × veículo), Ficha de Vistoria em 12 seções com mapa de avarias SVG interativo e Anexo IV (Devolução).
- **Impressão A4 / PDF:** Prévia em fundo branco independente do tema, com opção de imprimir o pacote completo ou documentos avulsos.

## Publicação no GitHub Pages
1. Crie um repositório no GitHub e envie os arquivos deste projeto (o `.gitignore` já protege arquivos `backup-*.json` e `.docx`).
2. No repositório, acesse **Settings → Pages**.
3. Em **Build and deployment → Source**, selecione **Deploy from a branch**.
4. Escolha a branch `main` e a pasta `/ (root)`, depois clique em **Save**.
5. Aguarde alguns instantes e acesse o link gerado (`https://<seu-usuario>.github.io/<seu-repositorio>/`).

database pass: 87vH3pVyLJdChtkd
