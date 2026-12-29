const lab06=location.hash==="#visita";
const ram06=new Map();
const alStorage = {
  getItem: (k) => lab06 ? ram06.get(k) : localStorage.getItem("NCHD01_" + k),
  setItem: (k, v) => lab06 ? ram06.set(k,v) : localStorage.setItem("NCHD01_" + k, v),
  removeItem: (k) => lab06 ? ram06.delete(k) : localStorage.removeItem("NCHD01_" + k),
};
