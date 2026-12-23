using Microsoft.VisualStudio.TestTools.UnitTesting;

namespace MethodLibrary.Tests;

[TestClass]
public class OriginalOracleTests : OracleTests
{
    protected override ILibrary Library { get; } = new OriginalLibrary();
}

[TestClass]
public class CorrectedOracleTests : OracleTests
{
    protected override ILibrary Library { get; } = new FixedLibrary();
}

/// <summary>So thư viện với một cách tính độc lập trên toàn miền hoặc trên dữ liệu ngẫu nhiên.</summary>
public abstract class OracleTests
{
    protected abstract ILibrary Library { get; }

    [TestMethod("OR01 primeCheck khớp phép thử chia trên toàn miền 0–1000")]
    public void PrimeCheckMatchesTrialDivision()
    {
        for (var n = 0; n <= 1000; n++)
        {
            var expected = n >= 2 && Enumerable.Range(2, Math.Max(0, (int)Math.Sqrt(n) - 1)).All(d => n % d != 0);
            Assert.AreEqual(expected, Library.PrimeCheck(n), $"n = {n}");
        }
    }

    [TestMethod("OR02 TinhTienDien khớp bảng giá bậc thang từ 0 đến 1000 kWh")]
    public void ElectricityBillMatchesTierTable()
    {
        (int Size, int Price)[] tiers =
            [(50, 1484), (50, 1533), (100, 1786), (100, 2242), (100, 2503), (int.MaxValue, 2587)];
        for (var used = 0; used <= 1000; used++)
        {
            var left = used;
            decimal cost = 0;
            foreach (var (size, price) in tiers)
            {
                var units = Math.Min(left, size);
                cost += units * price;
                left -= units;
            }
            Assert.AreEqual((double)(cost * 1.1m), Library.TinhTienDien(100, 100 + used), 0.01, $"{used} kWh");
        }
    }

    [TestMethod("OR03 QuickSort khớp Array.Sort trên 2000 mảng ngẫu nhiên")]
    public void QuickSortMatchesArraySort()
    {
        var random = new Random(20261223);
        for (var round = 0; round < 2000; round++)
        {
            var actual = Enumerable.Range(0, random.Next(1, 60)).Select(_ => random.Next(-50, 50)).ToArray();
            var expected = (int[])actual.Clone();
            Array.Sort(expected);
            Library.QuickSort(actual, 0, actual.Length - 1);
            CollectionAssert.AreEqual(expected, actual, $"Vòng {round}");
        }
    }

    [TestMethod("OR04 IsSymmetry khớp phép so với mảng đảo ngược")]
    public void SymmetryMatchesReverse()
    {
        var random = new Random(20261223);
        for (var round = 0; round < 2000; round++)
        {
            var array = Enumerable.Range(0, random.Next(0, 7)).Select(_ => random.Next(0, 2)).ToArray();
            var expected = array.SequenceEqual(array.Reverse());
            Assert.AreEqual(expected, Library.IsSymmetry(array, array.Length), string.Join('|', array));
        }
    }
}
