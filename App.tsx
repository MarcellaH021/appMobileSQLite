import { FlashList } from '@shopify/flash-list';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View, Modal } from 'react-native';
import * as SQLite from 'expo-sqlite';
import { MaterialIcons } from '@expo/vector-icons';

type Livro = {
  id?: number;
  nome: string;
  autor: string;
  preco: number;
};

const criaBD = async () => {
  const bd = await SQLite.openDatabaseAsync('meubanco1.db');

  await bd.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS livros (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      autor TEXT NOT NULL,
      preco REAL NOT NULL
    );
  `);

  const livros = await bd.getAllAsync<Livro>(
    'SELECT * FROM livros'
  );

  if (livros.length === 0) {
    await bd.runAsync(
      'INSERT INTO livros (nome, autor, preco) VALUES (?, ?, ?)',
      ['Harry Potter', 'J.K. Rowling', 59.90]
    );

    await bd.runAsync(
      'INSERT INTO livros (nome, autor, preco) VALUES (?, ?, ?)',
      ['Mistborn', 'Brandon Sanderson', 79.90]
    );

    await bd.runAsync(
      'INSERT INTO livros (nome, autor, preco) VALUES (?, ?, ?)',
      ['O Portal: Filha de Anandi', 'Ana de Mendonça', 69.90]
    );
  }


  await bd.closeAsync();
};

export default function App() {
  const [livros, setLivros] = useState<Livro[]>([]);
  const [nomeLivro, setNome] = useState('');
  const [autorLivro, setAutor] = useState('');
  const [precoLivro, setPreco] = useState('');

  const [modalAb, setModalAb] = useState(false);
  const [cadeLivro, CadeLiv] = useState<Livro | null>(null);

  useEffect(() => {
    iniciar();
  }, []);

  const iniciar = async () => {
    await criaBD();
    await getL();
  };


  //acha e puxa os livros
  const getL = async () => {
    const bd = await SQLite.openDatabaseAsync('meubanco1.db');

    const resultado = await bd.getAllAsync<Livro>(
      'SELECT * FROM livros ORDER BY id DESC'
    );

    setLivros(resultado);
    console.log(`Livros Getados`);
    await bd.closeAsync();
  };


  // add Livro novo
  const postL = async () => {
    const bd = await SQLite.openDatabaseAsync('meubanco1.db');

    await bd.runAsync(
      'INSERT INTO livros (nome, autor, preco) VALUES (?, ?, ?)',
      [nomeLivro, autorLivro, Number(precoLivro)]
    );

    setNome('');
    setAutor('');
    setPreco('');

    console.log(`Livro ${nomeLivro} adicionado`);
    await bd.closeAsync();
    getL();
  };


  //abrir o modal de edição
  const abrirEdicao = (livro: Livro) => {
    CadeLiv(livro);
    setModalAb(true);
  };


  //att um livro
  const putL = async () => {
    if (!cadeLivro) return;

    const bd = await SQLite.openDatabaseAsync('meubanco1.db');

    await bd.runAsync(
      'UPDATE livros SET nome = ?, autor = ?, preco = ? WHERE id = ?',
      [
        cadeLivro.nome,
        cadeLivro.autor,
        cadeLivro.preco,
        cadeLivro.id
      ]
    );

    console.log(`Livro ${cadeLivro.nome} atualizado`);
    await bd.closeAsync();

    setModalAb(false);
    CadeLiv(null);

    getL();
  };


  // remove um livro
  const deleteL = async (id?: number) => {
    const bd = await SQLite.openDatabaseAsync('meubanco1.db');

    await bd.runAsync(
      'DELETE FROM livros WHERE id = ?',
      [id]
    );

    console.log(`Livro ${nomeLivro} removido`);
    await bd.closeAsync();

    getL();
  };



  return (
    <View style={styles.container}>

      <View style={styles.linha}>
        <TextInput
          style={styles.input}
          value={nomeLivro}
          placeholder="Nome do livro"
          onChangeText={setNome}
        />

        <TextInput
          style={styles.input}
          value={autorLivro}
          placeholder="Autor"
          onChangeText={setAutor}
        />

        <TextInput
          style={styles.input}
          value={precoLivro}
          placeholder="Preço"
          keyboardType="numeric"
          onChangeText={setPreco}
        />

        <TouchableOpacity style={styles.botao} onPress={postL}>
          <Text style={{ color: 'white' }}>Adicionar</Text>
        </TouchableOpacity>
      </View>

      <FlashList
        data={livros}
        estimatedItemSize={80}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <View style={styles.item}>
            <Text style={styles.texto}>
              {item.nome}
              {"\n"}Autor: {item.autor}
              {"\n"}R$ {item.preco}
            </Text>

            <View style={styles.linhaBtns}>
              <TouchableOpacity
                style={styles.btnEditar}
                onPress={() => abrirEdicao(item)}
              >
                <MaterialIcons
                  name="edit-square"
                  size={22}
                  color="white"
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.btnRemover}
                onPress={() => deleteL(item.id)}
              >
                <MaterialIcons
                  name="highlight-remove"
                  size={22}
                  color="white"
                />
              </TouchableOpacity>
            </View>
          </View>
        )}
      />

      <Modal visible={modalAb} animationType="slide">
        <View style={styles.container}>
          <Text style={styles.titulo}>Editar Livro</Text>

          <TextInput
            style={styles.inputModal}
            value={cadeLivro?.nome}
            onChangeText={(text) =>
              CadeLiv({
                ...cadeLivro!,
                nome: text
              })
            }
          />

          <TextInput
            style={styles.inputModal}
            value={cadeLivro?.autor}
            onChangeText={(text) =>
              CadeLiv({
                ...cadeLivro!,
                autor: text
              })
            }
          />

          <TextInput
            style={styles.inputModal}
            keyboardType="numeric"
            value={String(cadeLivro?.preco)}
            onChangeText={(text) =>
              CadeLiv({
                ...cadeLivro!,
                preco: Number(text)
              })
            }
          />

          <TouchableOpacity
            style={styles.botao}
            onPress={putL}
          >
            <Text style={{ color: 'white' }}>Salvar</Text>
          </TouchableOpacity>

          <TouchableOpacity
                style={styles.btnFechar}
                onPress={() => setModalAb(false)}
              >
                <MaterialIcons
                  name="highlight-remove"
                  size={22}
                  color="white"
                />
              </TouchableOpacity>
        </View>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 15,
    paddingTop: 60
  },

  titulo: {
    fontSize: 22,
    marginBottom: 20,
    textAlign: 'center'
  },

  linha: {
    gap: 10,
    marginBottom: 20
  },

  linhaBtns: {
    flexDirection: 'row'
  },

  input: {
    borderWidth: 1,
    borderRadius: 5,
    padding: 10
  },

  inputModal: {
    borderWidth: 1,
    borderRadius: 5,
    padding: 10,
    marginBottom: 15
  },

  botao: {
    backgroundColor: '#7c3eb3ff',
    padding: 12,
    borderRadius: 5,
    alignItems: 'center'
  },

  item: {
    backgroundColor: '#a775d3ff',
    padding: 15,
    marginBottom: 10,
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'space-between'
  },

  texto: {
    color: 'white',
    width: '75%'
  },

  btnEditar: {
    backgroundColor: '#457ed4ff',
    width: 40,
    height: 40,
    borderRadius: 5,
    justifyContent: 'center',
    alignItems: 'center'
  },

  btnRemover: {
    backgroundColor: '#d13f3fff',
    width: 40,
    height: 40,
    borderRadius: 5,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 5
  },

  btnFechar: {
    backgroundColor: '#d13f3fff',
    width: 40,
    height: 40,
    borderRadius: 5,
    alignSelf: 'flex-end',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 5
  }
});