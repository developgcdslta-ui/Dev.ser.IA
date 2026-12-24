"""Lê os bilhetes e as transmissões de ../10-historia.md e escreve fonte/ativos/dados/historia.json.

    python3 -B gera_historia.py

O texto mora no documento; aqui ficam só o tipo de papel, o título, o lugar curto e a assinatura de cada bilhete.
Os capítulos e objetivos vêm de capitulos.json, ao lado, que é escrito à mão.
"""
import json, re, pathlib
AQUI = pathlib.Path(__file__).parent
doc = (AQUI / '../10-historia.md').read_text(encoding='utf-8')
# n: (papel, título, lugar, assinatura tirada do fim do texto)
P = {
 1: ('oficial', 'Comboio 14', 'Rodovia, lona do caminhão', 'Defesa Civil do Vale do Corisco'), 2: ('caderno', 'Painel do caminhão', 'Rodovia, caminhão da frente', ''),
 3: ('crianca', 'Para a vó', 'Sítio, na cerca', 'Nilo'), 4: ('caderno', 'Tampa do poço', 'Sítio, no poço', 'Marta'), 5: ('parede', 'Pichado na placa', 'Rodovia, ponta da fila', ''),
 6: ('aviso', 'Fechado', 'Mercadinho da Vila, porta', 'Zilda'), 7: ('livro', 'Caderno de fiado', 'Mercadinho da Vila, balcão', 'Zilda'), 8: ('aviso', 'Regras da igreja', 'Igreja da Vila, quadro de avisos', 'Zilda'),
 9: ('crianca', 'A noite do seu Olavo', 'Igreja da Vila, banco da frente', 'Nilo'), 10: ('oficial', 'Ponto de embarque 3', 'Campo de futebol da Vila', ''), 11: ('livro', 'Livro de ocorrências', 'Posto policial da Vila', ''),
 12: ('aviso', 'Não atravesse com chuva', 'Ponte Velha, guarita', ''), 13: ('laudo', 'Passagem de plantão', 'Hospital, recepção', 'Lia'), 14: ('caderno', 'Ala de isolamento', 'Hospital, 2º andar', 'Lia'),
 15: ('caderno', 'Se a Marta aparecer', 'Hospital, sala da enfermagem', 'Lia'), 16: ('laudo', 'À Diretoria', 'Edifício Aurora, escritório da CMC', 'Ivo Taveira, geologia'), 17: ('oficial', 'Resposta da Diretoria', 'Edifício Aurora, escritório da CMC', 'Diretoria de Operações, CMC'),
 18: ('caderno', 'O cloro não faz nada', 'Estação de tratamento', ''), 19: ('crianca', 'Catorze garrafas', 'Rodoviária, banco do ônibus', 'Nilo'), 20: ('aviso', 'A banheira', 'Edifício Aurora, 2º andar', ''),
 21: ('caderno', 'Para quem ouviu meu rádio', 'Garagem da frota', 'Tião'), 22: ('laudo', 'Manifesto de carga', 'Armazém da CMC, doca', ''), 23: ('caderno', 'Turno da noite', 'Usina de beneficiamento', ''), 24: ('caderno', 'Minha água acabou', 'Ferro-velho', 'Tião'),
 25: ('oficial', 'Triagem', 'Posto de controle', ''), 26: ('laudo', 'Laudo 7', 'Hospital de campanha', ''), 27: ('oficial', 'Operação Vazante', 'Comando', 'Cap. Renan Dorneles'), 28: ('caderno', 'A autorização não veio', 'Comando, gaveta', 'Renan'),
 29: ('oficial', 'Voo 6', 'Heliponto', ''), 30: ('caderno', 'Furei onde mandaram', 'Galeria 9', 'Ivo'), 31: ('livro', 'Diário da captação', 'Captação', 'Marta'), 32: ('aviso', 'Turno C', 'Vila dos mineiros', ''), 33: ('laudo', 'Amostra da Galeria 9', 'Laboratório da CMC', ''),
}
B = {}
for m in re.finditer(r'^\| `bilhete-(\d\d)` \| (\d) \| .*? \| (.*?) \|$', doc, re.M):
    n = int(m[1]); papel, titulo, lugar, assina = P[n]; txt = m[3].strip()
    if assina:
        nu = assina.split(',')[0]; i = txt.rfind(nu); assert i > 0 and i > len(txt) - len(assina) - 6, (n, assina); txt = txt[:i].rstrip()
    assert len(txt.split()) <= 62, n
    B[n] = {'n': n, 'cap': int(m[2]), 'papel': papel, 'titulo': titulo, 'lugar': lugar, 'txt': txt, 'assina': assina}
assert len(B) == 33, len(B)
R = {}
for m in re.finditer(r'^\| `(radio-\d\d)` \| .*? \| (Marta|Tião|Capitão Renan)[^|]*\| (.*?) \|$', doc, re.M):
    R[m[1]] = {'quem': m[2], 'txt': m[3].strip()}
assert len(R) == 23, sorted(R)
saida = {'versao': 1, 'capitulos': json.loads((AQUI / 'capitulos.json').read_text(encoding='utf-8')), 'bilhetes': [B[k] for k in sorted(B)], 'radios': R}
arq = AQUI / '../../fonte/ativos/dados/historia.json'
arq.write_text(json.dumps(saida, ensure_ascii=False, separators=(',', ':')), encoding='utf-8'); print(arq.resolve(), arq.stat().st_size, 'bytes')
