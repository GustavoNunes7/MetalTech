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
    const resposta=await fetch('/api/cadastro',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({nome,telefone,email,senha,endereco})});
    const data=await resposta.json();
    if(!resposta.ok)throw new Error(data.erro||'Não foi possível criar a conta.');
    if(data.token){localStorage.setItem('pz_token',data.token);localStorage.setItem('pz_usuario',JSON.stringify(data.usuario));}
    alert('Conta criada com sucesso! Você já pode entrar na MetalTech.');
    window.location.href='index.html';
  }catch(e){mostrarErro(e.message);}
  finally{btn.disabled=false;btn.textContent='Novo Login';}
}
