async function criarLogin() {
  const valor = id => document.getElementById(id)?.value?.trim() || '';
  const nome=valor('l-name'), telefone=valor('l-telefone'), email=valor('l-email').toLowerCase();
  const senha=document.getElementById('l-senha')?.value || '';
  const endereco={rua:valor('c-rua'),numero:valor('c-num'),bairro:valor('c-bairro'),cidade:valor('c-cidade'),cep:valor('c-cep'),complemento:valor('c-comp')};
  const erro=document.getElementById('login-erro'), btn=document.getElementById('btn-login');
  const mostrarErro=msg=>{erro.style.display='block';erro.textContent=msg;};
  if(!nome||!telefone||!email||!senha){mostrarErro('Preencha nome, telefone, e-mail e senha.');return;}
  if(senha.length<8){mostrarErro('A senha deve possuir pelo menos 8 caracteres.');return;}
  btn.disabled=true;btn.textContent='Criando conta...';erro.style.display='none';
  try{
    const resposta=await fetch('/api/cadastro',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({nome,telefone,email,senha,endereco})});
    const data=await resposta.json();
    if(!resposta.ok)throw new Error(data.erro||'Não foi possível criar a conta.');
    alert('Conta criada com sucesso! Você já pode entrar na MetalTech.');
    window.location.href='index.html';
  }catch(e){mostrarErro(e.message);}
  finally{btn.disabled=false;btn.textContent='Criar conta';}
}


// Alterna a visualização da senha no formulário de criação de conta.
function togglePassword() {
  const campo = document.getElementById('l-senha');
  const botao = document.getElementById('btn-show-pass');
  if (!campo || !botao) return;

  const mostrar = campo.type === 'password';
  campo.type = mostrar ? 'text' : 'password';
  botao.setAttribute('aria-label', mostrar ? 'Ocultar senha' : 'Mostrar senha');
  botao.setAttribute('aria-pressed', String(mostrar));
  botao.innerHTML = mostrar
    ? '<i class="fa-regular fa-eye-slash" aria-hidden="true"></i>'
    : '<i class="fa-regular fa-eye" aria-hidden="true"></i>';
}
