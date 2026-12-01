// Autor: Luis Travaglini
// Configura a conexão Oracle por variáveis de ambiente e executa consultas e transações.
// Também converte nomes de campos para camelCase; credenciais não devem ficar no código.
import oracledb from "oracledb";

export async function conectarOracle() {
    const { TRAK_DB_USER, TRAK_DB_PASSWORD, TRAK_DB_CONNECT_STRING } = process.env;
    if (!TRAK_DB_USER || !TRAK_DB_PASSWORD || !TRAK_DB_CONNECT_STRING) {
        throw new Error("Configure TRAK_DB_USER, TRAK_DB_PASSWORD e TRAK_DB_CONNECT_STRING.");
    }
    return oracledb.getConnection({
        user: TRAK_DB_USER,
        password: TRAK_DB_PASSWORD,
        connectString: TRAK_DB_CONNECT_STRING
    });
}

export function paraCamel(linha: Record<string, unknown>): Record<string, any> {
    const novo: Record<string, any> = {};
    for (const [chave, valor] of Object.entries(linha)) {
        const nome = chave.toLowerCase().replace(/_([a-z])/g, (_, letra) => letra.toUpperCase());
        novo[nome] = valor;
    }
    return novo;
}

export async function executarQuery(sql: string, binds: oracledb.BindParameters = []) {
    const conexao = await conectarOracle();
    try {
        return await conexao.execute<any>(sql, binds, {
            outFormat: oracledb.OUT_FORMAT_OBJECT,
            autoCommit: true
        });
    } finally {
        await conexao.close();
    }
}

export async function executarTransacao(comandos) {
    const conexao = await conectarOracle();
    try {
        for (const [sql, binds] of comandos) {
            await conexao.execute(sql, binds);
        }
        await conexao.commit();
    } catch (erro) {
        await conexao.rollback();
        throw erro;
    } finally {
        await conexao.close();
    }
}
