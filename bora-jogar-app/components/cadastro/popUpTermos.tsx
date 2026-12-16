import React from 'react';
import { View, Text } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import Modal from 'react-native-modal';
import Botao from '../botao';

// PopUp que aparece quando a pessoa clica para ler os termos
// Tem um botão de aceitar ao final que muda o toggle do botão de cadastro para ACEITO
interface PopUpTermosProps {
    readonly isVisible: boolean;
    readonly toggleModal: () => void;
    readonly onPress: () => void;
} 

export default function PopUpTermos({ isVisible, toggleModal, onPress }: PopUpTermosProps) {
    // Função para formatar o texto e aplicar o estilo nas palavras em uppercase, ignorando a primeira palavra
    const formatText = (text: string, numero: string) => {
        const words = text.split(' '); // Divide o texto em palavras
        return words.map((word, index) => {

        // Destaca o nome do app ("Bora jogar"), que ocupa duas palavras, ignorando pontuação no fim
        const palavra = word.replace(/[.,;:]$/, '');
        const ehNomeDoApp =
            (palavra === 'Bora' && words[index + 1]?.replace(/[.,;:]$/, '') === 'jogar') ||
            (palavra === 'jogar' && words[index - 1] === 'Bora');
        if (ehNomeDoApp) {
            return (
            <Text key={`${index}-${word}`} className={"font-urbanist font-bold text-sm"}>
                {word}{' '}
            </Text>
            );
        }

        // Para palavras que não são maiúsculas ou são a primeira palavra
        return <Text key={`${index}-${word}`} className={"font-urbanist text-sm"}>{word}{' '}</Text>;
        });
    };

    const termosTextoUM = [
        { numero: '1.1', texto: "A aceitação dos Termos de Uso é absolutamente indispensável à utilização do aplicativo Bora jogar, tanto por pessoas físicas como por pessoas jurídicas. Qualquer pessoa física ou jurídica, doravante nominada USUÁRIO, que pretenda utilizar os serviços da plataforma deverá aceitar os termos abaixo. Se você não estiver de pleno acordo com qualquer um dos termos ou condições estabelecidas nos Termos de Uso, o seu usufruto da plataforma é vedado."},
        { numero: '1.2', texto: "Os Termos e Condições de Uso regulamentam a utilização da plataforma, que pertence ao aplicativo Bora jogar."},
        { numero: '1.3', texto: "A ferramenta está disponível para aqueles com capacidade civil para utilizá-la. Caso o USUÁRIO não possua capacidade para acessar a plataforma, quando for mencionado USUÁRIO neste Termo será então entendido também que as declarações tenham sido prestadas por seu responsável legal."},
        { numero: '1.4', texto: "Ao DESENVOLVEDOR se reserva o direito de modificar a qualquer momento a apresentação, configuração e disponibilização da plataforma. O mesmo se aplica a estes Termos e Condições de Uso, estabelecidos como condição fundamental para a utilização do serviço."},
        { numero: '1.5', texto: "Os Termos de Uso permanecerão em vigor enquanto o USUÁRIO utilizar a plataforma. Ao DESENVOLVEDOR reserva-se o direito de alterar os Termos de Uso a qualquer momento. Quaisquer alterações entrarão em vigor após a publicação da versão atualizada dos Termos de Uso na plataforma, sendo amplamente divulgado para seus USUÁRIOS, conforme previsto em lei. Ao continuar acessando após ser fornecido um aviso de modificação, você concorda em sujeitar-se aos Termos modificados. Caso você não concorde com as alterações, deverá cessar todo e qualquer uso da plataforma e solicitar ao aplicativo o cancelamento da sua inscrição no menu de configurações, caso tenha feito a inscrição. Recomenda-se que você se atente aos comunicados em redes sociais ou na própria plataforma a respeito das atualizações dos serviços, para que esteja ciente de quaisquer modificações."}
    ];

    const termosTextoDOIS = [
        { numero: '2.1', texto: 'Para utilizar os serviços do aplicativo, você deverá baixá-lo na loja virtual de sua preferência; Apple Store ou Play Store.  Além disso, o USUÁRIO pode se inscrever no aplicativo. Com isso, o USUÁRIO passará a poder cadastrar seu time, marcar partidas, registrar resultados e acompanhar as estatísticas e as finanças do time. Ao realizar a inscrição, você garante que todas as informações que enviar serão atualizadas e verdadeiras, e que as manterá desta forma e será necessário o upload de documentos, confirmação cadastral por email, sendo vedada a duplicidade de cadastro, ou seja, não será permitido dois, ou mais, cadastros com o mesmo email ou CPF. Você pode solicitar a qualquer momento a exclusão do seu cadastro na plataforma do aplicativo, a qual deve ser feita entrando em contato com os administradores da plataforma pelo formulário disponibilizado no aplicativo, garantindo a exclusão dos dados cadastrados, conforme previsto em lei. '},
        { numero: '2.2', texto: 'É de responsabilidade sua, como USUÁRIO, e do aplicativo, como plataforma de serviços, a confidencialidade de todas as atividades que venham a surgir por meio de sua conta. Ao aceitar os Termos de Uso, você concorda em manter atualizados seus dados.'},
        { numero: '2.3', texto: 'A plataforma busca empregar medidas regulares de segurança para prevenir o envio de spam não autorizado a esta. No entanto, o aplicativo não pode garantir a segurança absoluta da mesma ou das informações pessoais que você fornece, assim como não se pode assegurar que as medidas de segurança irão evitar que terceiros acessem ilegalmente os serviços e seus conteúdos. Portanto, inclusive para a sua segurança, o aplicativo pode excluir a sua inscrição na plataforma a qualquer momento e sem aviso prévio, se tiver motivos para acreditar que um terceiro está utilizando a mesma. Tendo em vista a situação exposta, você concorda em notificar imediatamente o aplicativo de qualquer uso não autorizado da sua conta, ou qualquer outra infração de segurança, e em aceitar todos os riscos de acesso não autorizado aos dados do USUÁRIO e quaisquer outras informações ou conteúdos que você fornecer ao aplicativo.'},
    ];

    const termosTextoTRES = [
        { numero: '3.1', texto: 'Para acessar a plataforma do aplicativo, bem como realizar a inscrição na plataforma, não é necessário realizar nenhum tipo de pagamento direto ao DESENVOLVEDOR.'}
    ];

    const termosTextoQuatro = [
        { numero: '4.1', texto: 'A finalidade da plataforma é facilitar a organização do futebol amador, permitindo encontrar adversários, marcar partidas, gerenciar o elenco, registrar resultados e estatísticas e controlar as despesas do time.'},
        { numero: '4.2', texto: ' FUNCIONAMENTO DO APLICATIVO: '}
    ];

    const termosTextoCinco = [
        { numero: '5.1', texto: 'O DESENVOLVEDOR não exerce nenhum poder nem possui qualquer responsabilidade por atos praticados pelo USUÁRIO que manifestem conteúdo conflitante ao interesse dos demais, tampouco pelos campos e quadras onde as partidas ocorrerão, má prestação de serviço, atendimento ineficaz, custo ou erro quanto a informação fornecida, sendo este apenas um rol exemplificativo, tendo em vista que a natureza da relação entre o USUÁRIO e o prestador direto do serviço pode se tornar consumerista.'},
        { numero: '5.2', texto: 'O DESENVOLVEDOR não terá a responsabilidade de confirmar a identidade dos USUÁRIOS, bem como não terá a responsabilidade de confirmar ou verificar as qualificações, o histórico. '},
        { numero: '5.3', texto: 'O DESENVOLVEDOR tomará todas as medidas possíveis para manter a confidencialidade e a segurança de qualquer dado fornecido pelos USUÁRIOS, porém não responderá por prejuízo que possa ser derivado da violação dessas medidas por parte de terceiros que utilizem as redes públicas ou a internet, subvertendo os sistemas de segurança para acessar as informações dos USUÁRIOS.'}
    ];

    const termosTextoSeis = [
        { numero: '6.1', texto: 'O DESENVOLVEDOR não se responsabiliza pelas obrigações tributárias que recaiam sobre as atividades dos USUÁRIOS da plataforma.'},
        { numero: '6.2', texto: 'As pessoas jurídicas disponibilizarão os dados do seu representante legal.'},
        { numero: '6.3', texto: 'O USUÁRIO se compromete a fornecer seus dados pessoais de forma verdadeira e precisa, devendo atualizá-los sempre que ocorrer alguma alteração.'},
        { numero: '6.4', texto: 'É vedado ao USUÁRIO modificar, copiar, distribuir, transmitir, exibir, realizar, reproduzir, publicar, disponibilizar, licenciar ou criar obras derivadas a partir das informações coletadas no aplicativo Bora jogar, bem como transferir ou vender tais.'},
        { numero: '6.5', texto: 'O USUÁRIO se compromete a não utilizar linguagem inapropriada e/ou abusiva.'}
    ];

    const termosTextoSete = [
        { numero: '7.1', texto: 'Todos os direitos intelectuais e industriais relacionados à plataforma do aplicativo, assim como marca, patente, operações, software, domínio, emblemas, logotipos, design de páginas e peças publicitárias, estrutura, conteúdos, estabelecimentos, acesso ao campo dos USUÁRIOS e informações, ferramentas, símbolos e expressões que caracterizem os serviços do aplicativo são de inteira propriedade do DESENVOLVEDOR, estando protegidos pelas normas de proteção à propriedade intelectual não sendo concedida nenhuma extensão de uso ao USUÁRIO, salvo quando houver prévia autorização expressa dos representantes legais da empresa.'},
        { numero: '7.2', texto: 'O DESENVOLVEDOR concede ao USUÁRIO, de forma pessoal, revogável, intransferível e não exclusiva, o direito e a licença para acessar e usar os serviços, contanto que o USUÁRIO não copie, modifique, crie trabalho derivado, faça engenharia reversa, faça montagem reversa, tente descobrir qualquer código fonte, venda, atribua, conceda direito real de garantia ou transfira qualquer direito nos serviços. O USUÁRIO concorda em não acessar os serviços de nenhuma outra forma a não ser pelas interfaces fornecidas pelo aplicativo.'},
        { numero: '7.3', texto: 'A plataforma pode linkar outros sites da rede, o que não significa que esses sites sejam de propriedade ou operados pelo aplicativo. Não possuindo controle sobre esses sites, o DESENVOLVEDOR não será responsável pelos conteúdos, práticas e serviços ofertados nos mesmos. A presença de links para outros sites não implica relação de sociedade, de supervisão, de cumplicidade ou solidariedade do DESENVOLVEDOR para com esses sites e seus conteúdos.'},
        { numero: '7.4', texto: 'Ao enviar qualquer conteúdo ou informação para a plataforma, incluindo textos, tais como nomes de times e jogadores, escudos, fotos, resultados de partidas, gravações de voz e outros materiais, o USUÁRIO declara autorizar, de forma gratuita, não exclusiva, perpétua, global e livre de royalty, o uso do material pelo DESENVOLVEDOR, por qualquer modalidade e suporte, para publicação, reprodução, transmissão, retransmissão, distribuição, comunicação ao público, edição, adaptação e outras transformações, tradução para qualquer idioma, inclusão em quaisquer outras obras, representação, execução, uso por radiodifusão e outros meios de comunicação.'},
        { numero: '7.5', texto: 'Qualquer eventual omissão não implicará limitação de uso do material pelo DESENVOLVEDOR. Se o USUÁRIO não concorda em autorizar o aplicativo a utilizar sua contribuição conforme acima, o USUÁRIO então não deverá submeter qualquer material para a plataforma.'},
        { numero: '7.6', texto: 'Todos os direitos autorais patrimoniais sobre o material submetido pelo USUÁRIO continuam sendo de sua propriedade e seu nome será citado sempre que o material for utilizado pelo DESENVOLVEDOR, conforme informado pelo USUÁRIO, exceto se o espaço ou suporte físico em que for figurar não possibilitar essa citação. O DESENVOLVEDOR não está obrigado a utilizar os materiais enviados pelo USUÁRIO.'},
        { numero: '7.7', texto: 'O USUÁRIO reconhece e declara que em qualquer contribuição submetida para a plataforma, o material correspondente é de sua exclusiva criação, não constituindo violação de direitos autorais, marcas, segredos, direitos de personalidade, incluindo honra, intimidade, vida privada e a imagem das pessoas, direitos patrimoniais e quaisquer outros direitos de terceiros e que possui poderes para autorizar o uso do material pelo DESENVOLVEDOR conforme acima.'},
        { numero: '7.8', texto: 'Desde que citada a fonte (inclusive o nome do autor, quando possível e aplicável) e dentro das condições e limites previstos em lei, notadamente a Lei de Direitos Autorais (Lei n.º 9.610/98), o USUÁRIO não pode reproduzir, publicar, apresentar, alugar, oferecer ou expor qualquer cópia de qualquer conteúdo pertencente ao DESENVOLVEDOR sem o seu consentimento ou, no caso de conteúdo de autoria de terceiros, sem o consentimento do autor ou autora.'},
        { numero: '7.9', texto: 'O USUÁRIO se compromete a cumprir todas as leis nacionais e internacionais referentes aos Direitos de Propriedade Intelectual.'},
    ];

    const termosTextoOito = [
        { numero: '8.1', texto: 'Não é permitida a utilização de nenhum dispositivo, software, ou outro recurso que venha a interferir nas atividades e operações do aplicativo, bem como nas partidas, convites, contas ou seus bancos de dados. Qualquer intromissão, tentativa de, ou atividade que viole ou contrarie as leis de direito de propriedade intelectual e/ou as proibições estipuladas neste Termo de Uso, tornarão o responsável passível das ações legais pertinentes, sendo ainda responsável pelas indenizações por eventuais danos causados.'},
        { numero: '8.2', texto: 'O USUÁRIO se compromete a denunciar quaisquer abusos ou violação destes Termos e Condições de Uso ou de quaisquer direitos de terceiros que observar e/ou for vítima quando da utilização da ferramenta. O USUÁRIO pode reportar abusos e violações por meio das lojas de aplicativos utilizadas: Play store e Apple store.'},
        { numero: '8.3', texto: 'Todo conteúdo que o USUÁRIO publica utilizando a Ferramenta é uma informação que, por sua natureza e característica, é pública, aberta e não confidencial. Ao revelar dados pessoais, tais como seu nome e endereço de e-mail no perfil do time, o USUÁRIO aceita e compreende que essa informação pode ser coletada e usada por outras pessoas para se comunicarem com ele, sem que seja imputável qualquer responsabilidade ao DESENVOLVEDOR. Desta forma, o DESENVOLVEDOR recomenda que o USUÁRIO seja, portanto, cuidadoso ao decidir compartilhar qualquer dado pessoal na Plataforma.'},
    ];

    const termosTextoNove = [
        { numero: '9.1', texto: 'Se exime de quaisquer responsabilidades sobre prejuízos resultantes de qualquer interrupção ou erro na plataforma, incluindo a impossibilidade de acessar a plataforma e/ou os websites relacionados a ele;'},
        { numero: '9.2', texto: 'Nega qualquer responsabilidade por quaisquer perdas ou danos decorrentes da utilização da plataforma ou de seu Conteúdo por parte do USUÁRIO. Você será o único responsável por qualquer perda ou dano resultante, incluindo qualquer perda de dados durante a utilização da plataforma (invasão de vírus, ou hackers, por exemplo);'},
        { numero: '9.3', texto: 'Não se responsabiliza por qualquer conteúdo impreciso ou incorreto causado por qualquer falha de equipamento ou programação publicado na plataforma;'},
        { numero: '9.4', texto: 'Não oferece quaisquer garantias com relação à funcionalidade da plataforma, à precisão das informações cadastradas pelos USUÁRIOS, como dados de times, jogadores, partidas e resultados, e à propriedade intelectual de terceiros;'},
        { numero: '9.5', texto: 'Não é responsável pela conduta online ou offline dos USUÁRIOS; '},
        { numero: '9.6', texto: 'Recomenda que todo combinado entre USUÁRIOS, como datas, locais e a divisão de valores, seja feito com cautela e bom senso, pois em nenhum caso o DESENVOLVEDOR será responsável pelo lucro cessante ou por qualquer outro dano e/ou prejuízo que o USUÁRIO possa sofrer devido a esses combinados;'},
        { numero: '9.7', texto: 'A responsabilidade para com o USUÁRIO, por qualquer causa, e independentemente da forma da ação, será limitada ao valor pago, se for o caso, pelo USUÁRIO o aplicativo;'},
        { numero: '9.8', texto: 'Não é proprietário nem responsável pelos campos e quadras onde as partidas acontecem, tampouco intervém nos pagamentos e combinados feitos entre os USUÁRIOS, como a divisão do aluguel da quadra.'},
    ];

    const termosTextoDez = [
        { numero: '10.1', texto: 'O DESENVOLVEDOR poderá alterar, a qualquer tempo, este Termo de Uso, visando seu aprimoramento e melhoria dos serviços prestados. O novo Termo de Uso entrará em vigor a partir de sua publicação na plataforma. Você será notificado pela plataforma ou por e-mail e, no prazo de 24 (vinte e quatro) horas contadas a partir da publicação das modificações, o USUÁRIO deverá comunicar-se por e-mail, caso não concorde com o Termo de Uso alterado. Nesse caso, o vínculo contratual deixará de existir, desde que não haja contas ou dívidas em aberto em nome do USUÁRIO. Não havendo manifestação no prazo estipulado, entender-se-á que o USUÁRIO aceitou tacitamente o novo Termo de Uso e o contrato continuará vinculando as partes.'},
        { numero: '10.2', texto: 'As alterações não vigorarão em relação às escolhas e compromissos já iniciados ao tempo em que as mesmas alterações sejam publicadas. Para estes, o Termo de Uso valerá com a redação anterior.'}
    ];

    const termosTextoOnze = [
        { numero: '11.1', texto: "Este Termo de Uso é regido pelas leis vigentes na República Federativa do Brasil, especificamente pelo Marco Civil da Internet (Lei 12.965/2014) e pela Lei Geral de Proteção de Dados (Lei 13.709/2018), e as partes submetem-se exclusivamente ao foro do domicílio do USUÁRIO, com renúncia a qualquer outro, por mais privilegiado que seja."}
    ];

    const termosTextoDoze = [
        { numero: '12.1', texto: 'Este Termo de Uso não gera nenhum contrato de sociedade, de mandato, franquia ou relação de trabalho entre o DESENVOLVEDOR e o USUÁRIO e seus contatos. O USUÁRIO manifesta ciência de que o DESENVOLVEDOR não é parte de nenhuma transação, nem possui controle algum sobre as partidas e os combinados feitos entre os USUÁRIOS. ' },
        { numero: '12.2', texto: 'Este Termo de Uso constitui o contrato integral entre você, USUÁRIO, e o aplicativo em relação ao uso da plataforma. O fato de o aplicativo não exercer ou executar qualquer direito ou disposição do contrato não significa uma renúncia a tal direito ou disposição. Este contrato se aplica na máxima extensão permitida por lei. A declaração de nulidade de qualquer cláusula ou item deste contrato não prejudicará as demais, que continuarão em vigor e deverão ser integralmente cumpridas.'},
        { numero: '12.3', texto: "Os resultados, placares e estatísticas exibidos no aplicativo são registrados pelos próprios USUÁRIOS. O DESENVOLVEDOR não garante a sua exatidão, mas pode remover registros falsos ou abusivos quando forem denunciados."}
    ];

    return (
        <Modal             
            isVisible={isVisible} // O modal deve ser controlado por um estado externo
            onBackdropPress={toggleModal} // Fecha o modal ao clicar fora dele
            onBackButtonPress={toggleModal} // Fecha o modal ao pressionar o botão de voltar
            animationIn="slideInUp" // Animação de entrada do modal
            animationOut="slideOutDown" // Animação de saída do modal
            backdropOpacity={0.5} // Opacidade do fundo quando o modal está aberto
        >
        <ScrollView
            contentContainerStyle={{
                padding: 32,
                paddingBottom: 32, // Adiciona margem no final para evitar cortes
            }}
            style={{
                backgroundColor: '#333333',
                borderRadius: 8,
                maxHeight: '60%',
                maxWidth: '90%',
                alignSelf: 'center',
            }}
        >
            <Text className="font-urbanist font-bold text-azul-secundario text-2xl text-center text-brand-primary">
                Termos de uso
            </Text>

            <View className="flex flex-row mt-2 justify-center">
            <Text className={"font-urbanist font-normal text-xs text-white"}>Por favor, leia </Text>
            <Text className={"font-urbanist font-bold text-xs text-white"}>atentamente </Text>
            <Text className={"font-urbanist font-normal text-xs text-white"}>o documento abaixo:</Text>
            </View>

            <View className="mt-4">
            <Text className={"font-urbanist font-bold text-sm text-white"}>
                1. ACEITAÇÃO DOS TERMOS E CONDIÇÕES DE USO
            </Text>

            {termosTextoUM.map((item, index) => (
                <View key={item.numero} className="flex flex-row mt-4">
                <Text className={"font-urbanist text-sm text-white"}>{item.numero}</Text>
                <Text className={"font-urbanist text-sm ml-2 text-justify mr-4 text-white"}>
                    {formatText(item.texto, item.numero)}
                </Text>
                </View>
            ))}

            <Text className={"font-urbanist font-bold text-sm text-white"}>
                2. CONTAS E REGISTROS
            </Text>

            {termosTextoDOIS.map((item, index) => (
                <View key={item.numero} className="flex flex-row mt-4">
                <Text className={"font-urbanist font-bold text-sm text-white"}>{item.numero}</Text>
                <Text className={"font-urbanist text-sm ml-2 text-justify mr-4 text-white"}>
                    {formatText(item.texto, item.numero)}
                </Text>
                </View>
            ))}

            <Text className={"font-urbanist font-bold text-sm mt-4 text-white"}>
                3. PAGAMENTOS E TAXAS
            </Text>

            {termosTextoTRES.map((item, index) => (
                <View key={item.numero} className="flex flex-row mt-4">
                <Text className={"font-urbanist font-bold text-sm text-white"}>{item.numero}</Text>
                <Text className={"font-urbanist text-sm ml-2 text-justify mr-4 text-white"}>
                    {item.texto}
                </Text>
                </View>
            ))}

            <Text className={"font-urbanist font-bold text-sm mt-4 text-white"}>
                4. DO SERVIÇO OFERTADO PELA PLATAFORMA
            </Text>

            {termosTextoQuatro.map((item, index) => (
                <View key={item.numero} className="flex flex-row mt-4">
                <Text className={"font-urbanist font-bold text-sm text-white"}>{item.numero}</Text>
                <Text className={"font-urbanist text-sm ml-2 text-justify mr-4 text-white"}>
                    {formatText(item.texto, item.numero)}
                </Text>
                </View>
            ))}
            
            <View className="flex flex-row flex-wrap mt-4 mb-1">
                <Text className={"font-urbanist font-bold text-sm text-white"}>4.2.1.</Text>
                <Text className={"font-urbanist text-sm ml-2 text-white"}>
                O 
                </Text>
                <Text className={"font-urbanist font-bold text-sm text-white"}> USUÁRIO,</Text>
                <Text className={"font-urbanist text-sm text-white"}> após o seu cadastro, </Text>
                <Text className={"font-urbanist text-sm text-white"}> onde informará:</Text>
            </View>

            <Text className={"text-white"}>{`\u25CF Nome do time e do patrono;`}</Text>
            <Text className={"text-white"}>{`\u25CF Sede, modalidade e categoria;`}</Text>
            <Text className={"text-white"}>{`\u25CF Endereço (CEP);`}</Text>
            <Text className={"text-white"}>{`\u25CF Telefone e e-mail;`}</Text>
            <Text className={"text-white"}>{`\u25CF Senha; e`}</Text>
            <Text className={"text-white"}>{`\u25CF Escudo do time.`}</Text>

            <Text className={"font-urbanist text-sm text-justify mt-4 text-white"}>
                Terá acesso ao perfil do time, com os dados cadastrais e o histórico de partidas. Além da tela de perfil, terá acesso às telas de busca de adversários, convites, agenda de jogos, registro de partidas, estatísticas, elenco, finanças e notificações.
            </Text>

            <Text className={"font-urbanist font-bold text-sm mt-4 text-white"}>
                5.	RESPONSABILIDADE DO DESENVOLVEDOR
            </Text>

            {termosTextoCinco.map((item, index) => (
                <View key={item.numero} className="flex flex-row mt-4">
                <Text className={"font-urbanist font-bold text-sm text-white"}>{item.numero}</Text>
                <Text className={"font-urbanist text-sm ml-2 text-justify mr-4 text-white"}>
                    {formatText(item.texto, item.numero)}
                </Text>
                </View>
            ))}

            <Text className={"font-urbanist font-bold text-sm mt-4 text-white"}>
                6.	RESPONSABILIDADE DO USUÁRIO
            </Text>

            {termosTextoSeis.map((item, index) => (
                <View key={item.numero} className="flex flex-row mt-4">
                <Text className={"font-urbanist font-bold text-sm text-white"}>{item.numero}</Text>
                <Text className={"font-urbanist text-sm ml-2 text-justify mr-4 text-white"}>
                    {formatText(item.texto, item.numero)}
                </Text>
                </View>
            ))}

            <Text className={"font-urbanist font-bold text-sm mt-4 text-white"}>
                7.	DIREITOS DE PROPRIEDADE INTELECTUAL E USO DE LICENÇA
            </Text>

            {termosTextoSete.map((item, index) => (
                <View key={item.numero} className="flex flex-row mt-4">
                <Text className={"font-urbanist font-bold text-sm text-white"}>{item.numero}</Text>
                <Text className={"font-urbanist text-sm ml-2 text-justify mr-4 text-white"}>
                    {formatText(item.texto, item.numero)}
                </Text>
                </View>
            ))}

            <Text className={"font-urbanist font-bold text-sm mt-4 text-white"}>
                8.	DENÚNCIA DE ABUSOS E VIOLAÇÃO
            </Text>

            {termosTextoOito.map((item, index) => (
                <View key={item.numero} className="flex flex-row mt-4">
                <Text className={"font-urbanist font-bold text-sm text-white"}>{item.numero}</Text>
                <Text className={"font-urbanist text-sm ml-2 text-justify mr-4 text-white"}>
                    {formatText(item.texto, item.numero)}
                </Text>
                </View>
            ))}

            <Text className={"font-urbanist font-bold text-sm mt-4 text-white"}>
                9.	LIMITAÇÃO DE RESPONSABILIDADES
            </Text>

            <Text className={"font-urbanist text-sm text-justify mt-4 text-white"}>
                A plataforma e seus Conteúdos são disponibilizados no estado em que se encontram e conforme estiverem disponíveis no aplicativo:
            </Text>

            {termosTextoNove.map((item, index) => (
                <View key={item.numero} className="flex flex-row mt-4">
                <Text className={"font-urbanist font-bold text-sm text-white"}>{item.numero}</Text>
                <Text className={"font-urbanist text-sm ml-2 text-justify mr-4 text-white"}>
                    {formatText(item.texto, item.numero)}
                </Text>
                </View>
            ))}

            <Text className={"font-urbanist font-bold text-sm mt-4 text-white"}>
                10.	MODIFICAÇÕES DO TERMO DE USO
            </Text>

            {termosTextoDez.map((item, index) => (
                <View key={item.numero} className="flex flex-row mt-4">
                <Text className={"font-urbanist font-bold text-sm text-white"}>{item.numero}</Text>
                <Text className={"font-urbanist text-sm ml-2 text-justify mr-4 text-white"}>
                    {formatText(item.texto, item.numero)}
                </Text>
                </View>
            ))}

            <Text className={"font-urbanist font-bold text-sm mt-4 text-white"}>
                11.	LEGISLAÇÃO APLICÁVEL E FORO
            </Text>

            {termosTextoOnze.map((item, index) => (
                <View key={item.numero} className="flex flex-row mt-4">
                <Text className={"font-urbanist font-bold text-sm text-white"}>{item.numero}</Text>
                <Text className={"font-urbanist text-sm ml-2 text-justify mr-4 text-white"}>
                    {formatText(item.texto, item.numero)}
                </Text>
                </View>
            ))}

            <Text className={"font-urbanist font-bold text-sm mt-4 text-white"}>
                12.	DISPOSIÇÕES GERAIS
            </Text>

            {termosTextoDoze.map((item, index) => (
                <View key={item.numero} className="flex flex-row mt-4">
                <Text className={"font-urbanist font-bold text-sm text-white"}>{item.numero}</Text>
                <Text className={"font-urbanist text-sm ml-2 text-justify mr-4 text-white"}>
                    {formatText(item.texto, item.numero)}
                </Text>
                </View>
            ))}      

            <Text className={"font-urbanist text-sm text-justify mr-2 mt-4 text-white"}>
                Os casos omissos neste instrumento serão resolvidos de conformidade com as disposições legais aplicáveis à espécie.
            </Text>    

            <Text className={"font-urbanist text-sm text-justify mr-2 mt-4 mb-4 text-white"}>
                Estes Termos de Uso foram atualizados pela última vez em 19 de janeiro de 2024.
            </Text>    

            <Botao 
                texto={'Li e concordo com os termos abordados'} 
                variant='primary'
                onPress={onPress}
                estaSubmetendo={false} // está sempre habilitado       
            />

            </View>

        </ScrollView>

        </Modal>
    );
}
