const list=document.getElementById('record-list');
document.getElementById('record-add').addEventListener('click',()=>{
 const field=document.getElementById('record-name');
 const name=field.value.trim();
 if(!name){document.getElementById('record-message').textContent='Type a sample name first.';return;}
 const row=document.createElement('tr');
 for(const value of [name,'Team member']){const cell=document.createElement('td');cell.textContent=value;row.append(cell);}
 const actions=document.createElement('td');
 const rename=document.createElement('button');rename.textContent='RENAME';rename.addEventListener('click',()=>{const fresh=prompt('Enter a new sample name',row.cells[0].textContent);if(fresh?.trim())row.cells[0].textContent=fresh.trim();});
 const remove=document.createElement('button');remove.textContent='REMOVE';remove.addEventListener('click',()=>row.remove());
 actions.append(rename,document.createTextNode(' '),remove);row.append(actions);list.append(row);field.value='';
 document.getElementById('record-message').textContent='Sample row added. Nothing was saved to a database.';
});
list.addEventListener('click',event=>{if(event.target.matches('[data-delete]')){event.target.closest('tr').remove();document.getElementById('record-message').textContent='Sample row removed from this preview only.';}if(event.target.matches('[data-edit]')){const row=event.target.closest('tr');const fresh=prompt('Enter a new sample name',row.cells[0].textContent);if(fresh?.trim())row.cells[0].textContent=fresh.trim();}});
