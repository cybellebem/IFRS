const { Builder, By, until } = require("selenium-webdriver");
const firefox = require("selenium-webdriver/firefox");

const BASE_URL = process.env.E2E_BASE_URL || "http://localhost:5173";
const VISIVEL = process.env.HEADLESS === "false";
const TIMEOUT = 10000;

const ADMIN = { email: "admin@ifrs.edu.br", password: "123456" };

/** Seletores da tela de login (atributos data-testid do Login.jsx). */
const SEL = {
  email: By.css('[data-testid="login-email"]'),
  senha: By.css('[data-testid="login-password"]'),
  entrar: By.css('[data-testid="login-submit"]'),
  erro: By.css('[data-testid="login-error"]'),
};

let driver;

/** Pausa só no modo visível, para a gravação do vídeo ficar acompanhável. */
const pausa = (ms = 700) => (VISIVEL ? driver.sleep(ms) : Promise.resolve());

/** Abre a tela de login sem nenhuma sessão salva no navegador. */
async function abrirLoginDeslogado() {
  await driver.get(`${BASE_URL}/login`);
  await driver.executeScript("window.localStorage.clear(); window.sessionStorage.clear();");
  await driver.navigate().refresh();
  await driver.wait(until.elementLocated(SEL.email), TIMEOUT);
}

/** Preenche o formulário e clica em "Entrar". */
async function fazerLogin(email, senha) {
  const campoEmail = await driver.findElement(SEL.email);
  await campoEmail.clear();
  await campoEmail.sendKeys(email);
  await pausa();

  const campoSenha = await driver.findElement(SEL.senha);
  await campoSenha.clear();
  await campoSenha.sendKeys(senha);
  await pausa();

  await driver.findElement(SEL.entrar).click();
}

beforeAll(async () => {
  const options = new firefox.Options().addArguments("--width=1280", "--height=800");
  if (!VISIVEL) options.addArguments("-headless");
  if (process.env.FIREFOX_BIN) options.setBinary(process.env.FIREFOX_BIN);

  driver = await new Builder().forBrowser("firefox").setFirefoxOptions(options).build();
});

afterAll(async () => {
  if (driver) await driver.quit();
});

describe("Login (ponta a ponta com Selenium)", () => {
  it("redireciona para o dashboard com credenciais válidas (sucesso)", async () => {
    await abrirLoginDeslogado();

    await fazerLogin(ADMIN.email, ADMIN.password);

    await driver.wait(until.urlContains("/dashboard"), TIMEOUT);
    expect(await driver.getCurrentUrl()).toContain("/dashboard");
    expect(await driver.findElements(SEL.email)).toHaveLength(0); // formulário saiu da tela
    await pausa(1500);
  });

  it("exibe mensagem de erro e permanece no login com senha incorreta (erro)", async () => {
    await abrirLoginDeslogado();

    await fazerLogin(ADMIN.email, "senha-errada");

    const alerta = await driver.findElement(SEL.erro);
    await driver.wait(until.elementTextMatches(alerta, /\S/), TIMEOUT);

    expect(await alerta.getText()).toContain("E-mail ou senha inválidos");
    expect(await driver.getCurrentUrl()).toContain("/login");
    await pausa(1500);
  });

  it("redireciona para o login ao acessar rota protegida sem sessão (erro)", async () => {
    await abrirLoginDeslogado();

    await driver.get(`${BASE_URL}/dashboard`);

    await driver.wait(until.urlContains("/login"), TIMEOUT);
    expect(await driver.getCurrentUrl()).toContain("/login");
    await pausa(1500);
  });
});
