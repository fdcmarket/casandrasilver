// pages/invoice.tsx atau components/Invoice.tsx

import React from 'react';
// Catatan: Jika Anda menggunakan next/image, Anda perlu import: import Image from 'next/image';

interface InvoiceProps {
  // Anda bisa mendefinisikan properti di sini
}

const logoPath = '/images/logos/casandra.jpg';

const Invoice: React.FC<InvoiceProps> = () => {
  // Styling dasar yang meniru tata letak nota
  const styles: { [key: string]: React.CSSProperties } = {
    container: {
      maxWidth: '800px',
      margin: '0 auto',
      padding: '20px',
      border: '1px solid #ccc',
      fontFamily: 'Arial, sans-serif',
      fontSize: '14px',
      position: 'relative',
    },
    header: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: '20px',
    },
    logoContainer: {
      display: 'flex',
      alignItems: 'center',
    },
    logoText: {
      fontWeight: 'bold',
      fontSize: '20px',
      color: '#8b008b', // Warna ungu yang mendekati logo
      marginLeft: '10px',
    },
    headerRight: {
      textAlign: 'right',
    },
    inputField: {
      borderBottom: '1px solid black',
      minWidth: '150px',
      padding: '2px 0',
      marginBottom: '10px',
    },
    sectionTitle: {
      fontWeight: 'bold',
      marginTop: '15px',
      marginBottom: '5px',
    },
    recipientBox: {
      border: '1px solid black',
      padding: '10px',
      minHeight: '80px',
      width: '40%',
    },
    imageBox: {
      border: '1px solid black',
      padding: '10px',
      minHeight: '250px',
      width: '55%',
      position: 'relative',
    },
    dataSection: {
      display: 'flex',
      justifyContent: 'space-between',
      marginTop: '20px',
    },
    itemData: {
      width: '40%',
    },
    itemField: {
      marginBottom: '8px',
      display: 'flex',
    },
    itemLabel: {
      fontWeight: 'bold',
      minWidth: '100px',
    },
    itemValue: {
      borderBottom: '1px solid #ddd', // Garis tipis untuk nilai
      flexGrow: 1,
    },
    terbilang: {
      marginTop: '15px',
    },
    noteAndSignature: {
      display: 'flex',
      justifyContent: 'space-between',
      marginTop: '30px',
    },
    noteText: {
      width: '50%',
      fontSize: '12px',
    },
    signature: {
      width: '40%',
      textAlign: 'center',
    },
    footer: {
      backgroundColor: '#8b008b',
      color: 'white',
      padding: '10px 20px',
      marginTop: '30px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderRadius: '0 0 5px 5px', // Jika ada batas di container utama
    },
    footerInfo: {
      display: 'flex',
      alignItems: 'center',
    },
    footerContact: {
      textAlign: 'right',
    }
  };

  // KOMPONEN LOGO DENGAN PATH YANG DIBERIKAN USER
  const LogoPlaceholder = () => (
    <div style={styles.logoContainer}>
      {/* Menggunakan tag <img> dengan path logo: /images/logos/casandra.jpg */}
      <img
        src={logoPath}
        alt="Casandra Silver Logo"
        style={{ width: '70px', height: '70px', objectFit: 'contain' }}
      />
      <span style={styles.logoText}>Casandra Silver</span>
    </div>
  );

  // Logo untuk footer (lebih kecil)
  const FooterLogo = () => (
    <div style={{ display: 'flex', alignItems: 'center' }}>
        <img
            src={logoPath}
            alt="Casandra Silver Logo"
            style={{ width: '30px', height: '30px', objectFit: 'contain' }}
        />
        <span style={{ fontWeight: 'bold', fontSize: '14px', marginLeft: '5px' }}>Casandra Silver</span>
    </div>
  );
  
  // Simulasikan watermark besar "8 Casandra Silver" di tengah
  const Watermark = () => (
    <div style={{
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        fontSize: '150px',
        color: 'rgba(139, 0, 139, 0.1)', // Warna ungu transparan
        pointerEvents: 'none',
        zIndex: 0, // Pastikan di belakang konten lain
        fontWeight: 'bold'
    }}>
    <img
        src={logoPath}
        alt="Watermark Logo"
        style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            opacity: 0.1, // Transparansi untuk watermark
        }}
    />
    </div>
  )

  return (
    <div style={styles.container}>
      <Watermark /> {/* Watermark di belakang konten */}
      
      {/* HEADER SECTION */}
      <div style={styles.header}>
        <LogoPlaceholder /> {/* Logo dengan path gambar */}
        <div style={styles.headerRight}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
            <span style={{ marginRight: '10px' }}>NOTA NO.</span>
            <div style={styles.inputField}></div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
            <span style={{ marginRight: '10px' }}>TANGGAL</span>
            <div style={styles.inputField}></div>
          </div>
        </div>
      </div>
      
      {/* RECIPIENT AND IMAGE SECTION */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px', zIndex: 1, position: 'relative' }}>
        <div>
          <span style={styles.sectionTitle}>KEPADA:</span>
          <div style={styles.recipientBox}>
            {/* Isi penerima */}
          </div>
        </div>
        <div style={styles.imageBox}>
          <span style={styles.sectionTitle}>Gambar</span>
          {/* Placeholder untuk gambar cincin di background, sudah ditangani di header */}
        </div>
      </div>

      {/* ITEM DATA SECTION */}
      <span style={styles.sectionTitle}>DATA BARANG</span>
      <div style={styles.dataSection}>
        <div style={styles.itemData}>
          <div style={styles.itemField}><span style={styles.itemLabel}>Jenis :</span><div style={styles.itemValue}></div></div>
          <div style={styles.itemField}><span style={styles.itemLabel}>Berat :</span><div style={styles.itemValue}></div></div>
          <div style={styles.itemField}><span style={styles.itemLabel}>Harga :</span><div style={styles.itemValue}></div></div>
          <div style={styles.itemField}><span style={styles.itemLabel}>Sub Total :</span><div style={styles.itemValue}></div></div>
          <div style={styles.itemField}><span style={styles.itemLabel}>Ongkos :</span><div style={styles.itemValue}></div></div>
          <div style={styles.itemField}><span style={{...styles.itemLabel, fontWeight: 'bolder'}}>Total Bayar :</span><div style={{...styles.itemValue, fontWeight: 'bolder'}}></div></div>
        </div>
        
        {/* Kode/Nama Barang di sisi kanan, menumpang pada ImageBox jika tata letaknya sama */}
        <div style={{ ...styles.itemData, width: '55%', paddingTop: '10px' }}>
          <div style={styles.itemField}><span style={styles.itemLabel}>Kode :</span><div style={styles.itemValue}></div></div>
          <div style={styles.itemField}><span style={styles.itemLabel}>Nama Barang :</span><div style={styles.itemValue}></div></div>
        </div>
      </div>
      
      {/* Terbilang Section */}
      <div style={styles.terbilang}>
        <span style={styles.sectionTitle}>Terbilang:</span>
        <div style={{ borderBottom: '1px solid black', padding: '5px 0' }}></div>
      </div>

      {/* NOTE AND SIGNATURE SECTION */}
      <div style={styles.noteAndSignature}>
        <div style={styles.noteText}>
          Barang yang sudah dibeli sudah di periksa bersama, jika barang dijual kembali wajib disertakan dengan nota ini.
        </div>
        <div style={styles.signature}>
          <span style={styles.sectionTitle}>Hormat kami,</span>
          <div style={{ height: '50px', marginTop: '30px', borderBottom: '1px solid #ccc' }}>
            {/* Area Tanda Tangan */}
          </div>
        </div>
      </div>

      {/* FOOTER SECTION */}
      <div style={styles.footer}>
        <div style={styles.footerInfo}>
          <FooterLogo /> {/* Logo mini dengan path gambar */}
          <div style={{ marginLeft: '20px' }}>
            Jl. Pramuka Komp. Ruko IBC C3, Garut, Jawa Barat.
          </div>
        </div>
        <div style={styles.footerContact}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            {/* Icon WA */} 📞 087 839 394 700
          </div>
          <div style={{ display: 'flex', alignItems: 'center', marginTop: '5px' }}>
            {/* Icon IG */} 📸 @casandrasilver_
          </div>
        </div>
      </div>
    </div>
  );
};

export default Invoice;
